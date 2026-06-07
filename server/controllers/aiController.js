import Store from '../models/Store.js';
import Visit from '../models/Visit.js';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper to search and compile attached spreadsheet/PDF data for NotebookLM mode
const getCSVContext = (query) => {
  const qLower = query.toLowerCase();
  let context = "";

  // 1. Read showroom_leads.csv (Excel Leads)
  try {
    const leadsPath = path.join(__dirname, '../../showroom_leads.csv');
    if (fs.existsSync(leadsPath)) {
      const content = fs.readFileSync(leadsPath, 'utf8');
      const lines = content.split('\n').map(l => l.trim()).filter(Boolean);
      const headers = lines[0];
      const matches = [];
      
      for (let i = 1; i < lines.length; i++) {
        const lineText = lines[i];
        // Match if any part of the query is in the line, or if the query is a general leads/excel question
        if (lineText.toLowerCase().includes(qLower) || qLower.includes("lead") || qLower.includes("priority") || qLower.includes("excel") || qLower.includes("sheet")) {
          matches.push(lineText);
        }
      }
      
      if (matches.length > 0) {
        context += `\n--- ATTACHED EXCEL DOCUMENT (showroom_leads.csv) ---\nHeaders: ${headers}\n${matches.slice(0, 20).join('\n')}\n`;
      }
    }
  } catch (err) {
    console.error("Error parsing showroom_leads.csv context:", err.message);
  }

  // 2. Read hitachi_may_sales_clean.csv (PDF May Sales Report)
  try {
    const salesPath = path.join(__dirname, '../../scratch/hitachi_may_sales_clean.csv');
    if (fs.existsSync(salesPath)) {
      const content = fs.readFileSync(salesPath, 'utf8');
      const lines = content.split('\n').map(l => l.trim()).filter(Boolean);
      const headers = lines[0];
      const matches = [];
      
      const isGeneralSalesQuery = qLower.includes("summary") || qLower.includes("comparison") || qLower.includes("compare") || qLower.includes("total") || qLower.includes("overall") || qLower.includes("report");
      
      if (isGeneralSalesQuery) {
        // Aggregate totals for a concise summary to avoid token overflow
        const storeCounts = {};
        const repCounts = {};
        for (let i = 1; i < lines.length; i++) {
          const parts = lines[i].split(',');
          if (parts.length >= 6) {
            const store = parts[1];
            const rep = parts[5];
            storeCounts[store] = (storeCounts[store] || 0) + 1;
            repCounts[rep] = (repCounts[rep] || 0) + 1;
          }
        }
        const topStores = Object.entries(storeCounts).sort((a,b) => b[1] - a[1]).slice(0, 10).map(([s,c]) => `* ${s}: ${c} sales`).join('\n');
        const topReps = Object.entries(repCounts).sort((a,b) => b[1] - a[1]).slice(0, 10).map(([r,c]) => `* ${r}: ${c} sales`).join('\n');
        
        context += `\n--- ATTACHED PDF DOCUMENT SUMMARY (hitachi_may_sales_clean.csv) ---\nTotal Sales: ${lines.length - 1} records.\nTop 10 Stores with Sales:\n${topStores}\nTop 10 Reps by Sales:\n${topReps}\n`;
      } else {
        for (let i = 1; i < lines.length; i++) {
          const lineText = lines[i];
          if (lineText.toLowerCase().includes(qLower) || qLower.includes("pdf") || qLower.includes("sales") || qLower.includes("report")) {
            matches.push(lineText);
          }
        }
        if (matches.length > 0) {
          context += `\n--- ATTACHED PDF DOCUMENT RECORDS (hitachi_may_sales_clean.csv) ---\nHeaders: ${headers}\n${matches.slice(0, 20).join('\n')}\n`;
        }
      }
    }
  } catch (err) {
    console.error("Error parsing hitachi_may_sales_clean.csv context:", err.message);
  }

  return context;
};


// High-efficiency lexical RAG engine for store profiles and visit remarks
const retrieveRelevantContext = (query, stores, visits) => {
  const qLower = query.toLowerCase().trim();
  const qTokens = qLower.split(/\s+/).filter(t => t.length > 2);

  const scoredStores = stores.map(store => {
    const storeIdStr = String(store._id || store.id);
    const storeVisits = visits.filter(v => String(v.storeId) === storeIdStr);
    
    // Concatenate all searchable text for this store
    const visitsText = storeVisits.map(v => `${v.date} ${v.metPerson} ${v.remarks}`).join(' ');
    const documentText = `${store.name} ${store.ownerName} ${store.address} ${store.potentialReason} ${visitsText}`.toLowerCase();

    let score = 0;

    // Highest weight: Direct full store name match
    if (qLower.includes(store.name.toLowerCase())) {
      score += 150;
    }

    // High weight: Overlap of key words in store name
    const nameParts = store.name.toLowerCase().split(/\s+/).filter(p => p.length > 2);
    nameParts.forEach(part => {
      if (qLower.includes(part)) score += 30;
    });

    // Moderate weight: Keyword matches in address/district
    if (store.address) {
      const addressLower = store.address.toLowerCase();
      if (qLower.includes('west') && addressLower.includes('west')) score += 20;
      if (qLower.includes('east') && addressLower.includes('east')) score += 20;
      if (qLower.includes('north') && addressLower.includes('north')) score += 20;
      if (qLower.includes('south') && addressLower.includes('south')) score += 20;
      if (qLower.includes('noida') && addressLower.includes('noida')) score += 20;
    }

    // Token match checks
    qTokens.forEach(token => {
      if (documentText.includes(token)) {
        score += 2;
      }
    });

    return { store, score, visits: storeVisits };
  });

  // Sort by score (descending)
  scoredStores.sort((a, b) => b.score - a.score);

  // If we have positive matches, return only those (up to 5 stores) to keep prompt context highly efficient
  const positiveMatches = scoredStores.filter(s => s.score > 0);
  if (positiveMatches.length > 0) {
    return positiveMatches.slice(0, 5);
  }

  // Fallback: If no matches are found, return top 3 stores
  return scoredStores.slice(0, 3);
};

// Dual-mode AI Controller with RAG support
// Route: POST /api/ai/ask
export const askQuestion = async (req, res) => {
  try {
    const { question } = req.body;

    if (!question || !question.trim()) {
      return res.status(400).json({ message: 'Please provide a valid question.' });
    }

    // Fetch all database records for RAG index
    const stores = await Store.find();
    const visits = await Visit.find();

    // 1. Build High-Efficiency RAG Context
    const retrievedRAG = retrieveRelevantContext(question, stores, visits);

    // 2. Build Attached Document Context (NotebookLM Mode)
    const csvContext = getCSVContext(question);

    // Compute basic database statistics for general inquiries
    const totalStores = stores.length;
    const onboardedCount = stores.filter(s => s.category === 'onboarded' || s.category === 'active' || s.status === 'onboarded').length;
    const interestedCount = stores.filter(s => s.category === 'alignment_required' || s.category === 'need_help' || s.status === 'interested').length;
    const rejectedCount = stores.filter(s => s.status === 'rejected').length;
    const totalVisits = visits.length;

    const databaseStatsSummary = `
DATABASE METRICS OVERVIEW:
- Total Registered Stores: ${totalStores}
- Status Breakdown: Onboarded: ${onboardedCount}, Interested: ${interestedCount}, Rejected: ${rejectedCount}
- Total CRM Visit Logs: ${totalVisits}
    `;

    const ragContextText = retrievedRAG.map(({ store, visits: storeVisits }) => {
      const visitsFormatted = storeVisits.map((v, i) => 
        `Visit #${i + 1} - Date: ${v.date || 'N/A'}, Met: ${v.metPerson || 'N/A'}, Remarks: "${v.remarks || 'No remarks'}"`
      ).join('\n  ');

      return `STORE NAME: "${store.name}"
Status: ${store.category || store.status}
Contact Person: ${store.ownerName || 'N/A'} (Mobile: ${store.ownerContact || 'N/A'})
Address: ${store.address || 'N/A'}
AMC Conversion Potential: ${store.potentialLevel || 'none'} (${store.potential || '0'} Units) (Reason: "${store.potentialReason || 'N/A'}")
Visit Remarks Logged:
  ${visitsFormatted || 'No visits logged yet.'}`;
    }).join('\n\n---\n\n');

    // Check if OpenAI Key is configured
    const apiKey = process.env.OPENAI_API_KEY;
    if (apiKey && apiKey.trim() !== '') {
      // Integration with OpenAI (primary AI provider)
      try {
        const systemPrompt = `You are an expert CRM Operations AI Assistant for a Regional Manager.
You have access to the relevant database records of electronics showrooms and visit logs in JSON format retrieved by a high-efficiency RAG search engine.
In addition, you have access to ATTACHED DOCUMENTS (NotebookLM Mode) representing spreadsheet leads and PDF sales transaction records.
Analyze the provided database stats, RAG retrieved store profiles, and attached document context to answer questions accurately, concisely, and professionally.

Always format your responses elegantly using markdown. Follow these structural guidelines:
1. For showroom profiles, key points, or status questions (e.g., "key points for Happy Refrigeration" or "What happened at Verma Electronics"):
   - Start with a clear header: "### 🏪 Showroom Profile: **[Store Name]**"
   - Use a markdown table for the profile details (Contact Person, Mobile Number, Address, Funnel Status, Active AMCs).
   - If there are visit logs, synthesize and summarize the observations, actions taken, and next steps as clean, professional bullet points under these exact subheadings:
     - "#### 🔍 Key Observations & Problems"
     - "#### ⚡ Action Taken"
     - "#### 📅 Next Steps & Follow-ups"
     Do not simply dump raw database text; provide a synthesized business summary of the remarks.
2. For lists of stores (e.g., interested, neglected, high potential), always use clean markdown tables with bold headers.`;

        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
              {
                role: 'system',
                content: systemPrompt
              },
              {
                role: 'user',
                content: `DATABASE CONTEXT & STATISTICS:
${databaseStatsSummary}

RETRIEVED RAG STORES & REMARKS CONTEXT:
${ragContextText}

ATTACHED DOCUMENTS CONTEXT (NotebookLM Mode):
${csvContext}

USER QUESTION:
${question}`
              }
            ],
            temperature: 0.2
          })
        });

        const data = await response.json();
        if (data.choices && data.choices[0] && data.choices[0].message) {
          return res.status(200).json({
            answer: data.choices[0].message.content,
            mode: 'OpenAI GPT Model (RAG Enabled)'
          });
        } else {
          console.warn("OpenAI response did not contain expected content schema:", JSON.stringify(data));
        }
      } catch (err) {
        console.warn("OpenAI API call failed, falling back to Gemini/local engine:", err.message);
      }
    }

    // Check if Google Gemini Key is configured (fallback AI provider)
    const geminiApiKey = process.env.GEMINI_API_KEY;
    if (geminiApiKey && geminiApiKey.trim() !== '') {
      try {
        const prompt = `You are an expert CRM Operations AI Assistant for a Regional Manager.
You have access to the relevant database records of electronics showrooms and visit logs in JSON format retrieved by a high-efficiency RAG search engine.
In addition, you have access to ATTACHED DOCUMENTS (NotebookLM Mode) representing spreadsheet leads and PDF sales transaction records.
Analyze the provided database stats, RAG retrieved store profiles, and attached document context to answer questions accurately, concisely, and professionally.

Always format your responses elegantly using markdown. Follow these structural guidelines:
1. For showroom profiles, key points, or status questions (e.g., "key points for Happy Refrigeration" or "What happened at Verma Electronics"):
   - Start with a clear header: "### 🏪 Showroom Profile: **[Store Name]**"
   - Use a markdown table for the profile details (Contact Person, Mobile Number, Address, Funnel Status, Active AMCs).
   - If there are visit logs, synthesize and summarize the observations, actions taken, and next steps as clean, professional bullet points under these exact subheadings:
     - "#### 🔍 Key Observations & Problems"
     - "#### ⚡ Action Taken"
     - "#### 📅 Next Steps & Follow-ups"
     Do not simply dump raw database text; provide a synthesized business summary of the remarks.
2. For lists of stores (e.g., interested, neglected, high potential), always use clean markdown tables with bold headers.

DATABASE CONTEXT & STATISTICS:
${databaseStatsSummary}

RETRIEVED RAG STORES & REMARKS CONTEXT:
${ragContextText}

ATTACHED DOCUMENTS CONTEXT (NotebookLM Mode):
${csvContext}

USER QUESTION:
${question}`;

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt }
                ]
              }
            ],
            generationConfig: {
              temperature: 0.2
            }
          })
        });

        const data = await response.json();
        if (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts[0]) {
          return res.status(200).json({
            answer: data.candidates[0].content.parts[0].text,
            mode: 'Google Gemini Model (RAG Enabled)'
          });
        } else {
          console.warn("Gemini response did not contain expected content schema:", JSON.stringify(data));
        }
      } catch (err) {
        console.warn("Google Gemini API call failed, falling back to local query engine:", err.message);
      }
    }

    // --- LOCAL SEMANTIC/RULE-BASED PARSER FALLBACK ---
    // This allows the app to function perfectly even offline/without API keys
    const qLower = question.toLowerCase().trim();

    // 1. SPECIFIC STORE QUERY: "What happened at Bala Pritam Electronics?" or "What happened at Verma Electronics?"
    let matchedStore = null;
    for (const store of stores) {
      const nameParts = store.name.toLowerCase().split(/\s+/).filter(p => p.length > 2);
      // Check if full name or major parts of store name appear in the question
      const matchesFullName = qLower.includes(store.name.toLowerCase());
      const matchesKeyParts = nameParts.length > 0 && nameParts.every(part => qLower.includes(part));
      
      if (matchesFullName || matchesKeyParts || qLower.includes(store.name.toLowerCase().replace(/\s+/g, ''))) {
        matchedStore = store;
        break;
      }
    }

    if (matchedStore) {
      const storeVisits = visits.filter(v => String(v.storeId) === String(matchedStore._id));
      storeVisits.sort((a, b) => new Date(b.date) - new Date(a.date)); // Newest first

      let responseText = `### 🏪 Showroom Profile: **${matchedStore.name}**\n\n`;
      responseText += `| Parameter | Value |\n`;
      responseText += `| :--- | :--- |\n`;
      responseText += `| **Contact Person** | ${matchedStore.ownerName || 'Not Specified'} |\n`;
      responseText += `| **Mobile Number** | \`${matchedStore.ownerContact || 'Not Configured'}\` |\n`;
      responseText += `| **Address** | ${matchedStore.address || 'Address Not Added'} |\n`;
      responseText += `| **Funnel Status** | \`${String(matchedStore.category || matchedStore.status).toUpperCase()}\` |\n`;
      responseText += `| **Active AMCs** | \`${matchedStore.potential || '0'} (${matchedStore.potentialLevel || 'none'})\` |\n\n`;

      if (matchedStore.potentialReason) {
        responseText += `> **Operational Notes:** "${matchedStore.potentialReason}"\n\n`;
      }

      responseText += `#### 📅 Recent Visits & Interaction Logs (${storeVisits.length})\n`;
      if (storeVisits.length === 0) {
        responseText += `⚠️ *No visit logs or field check-ins have been recorded for this showroom yet. Use "Quick Operations" on the dashboard to log a remark.*`;
      } else {
        storeVisits.forEach((v, idx) => {
          responseText += `\n**${idx + 1}. Visit Date: \`${v.date}\`**\n`;
          responseText += `* **Met Representative:** *${v.metPerson || 'Owner/Representative'}*\n`;
          responseText += `* **Remarks & Interaction Log:**\n`;
          const formattedRemarks = v.remarks.split('\n').map(line => `> ${line}`).join('\n');
          responseText += `${formattedRemarks}\n\n`;
        });
      }

      return res.status(200).json({
        answer: responseText,
        mode: 'Local Database Query (Store Profile Match)'
      });
    }

    // 2. INTERESTED STORES: "Which stores are interested in AMC?" or "interested in AMC"
    if (qLower.includes('alignment') || qLower.includes('help') || qLower.includes('interested') || qLower.includes('funnel') || qLower.includes('warm lead')) {
      const interestedStores = stores.filter(s => s.category === 'alignment_required' || s.category === 'need_help' || s.status === 'interested');
      
      let responseText = `### Showrooms Requiring Alignment / Help / Follow-up (${interestedStores.length})\n`;
      responseText += `These showrooms are either requiring alignment, need help, or are pending onboarding conversions:\n\n`;

      if (interestedStores.length === 0) {
        responseText += `*No showrooms currently in 'Interested' status.*`;
      } else {
        responseText += `| Showroom Name | Contact Person | Mobile Number | Initial Operational Remarks |\n`;
        responseText += `| :--- | :--- | :--- | :--- |\n`;
        interestedStores.forEach(s => {
          responseText += `| **${s.name}** | ${s.ownerName || 'N/A'} | \`${s.ownerContact || 'N/A'}\` | *${s.potentialReason || 'No notes'}* |\n`;
        });
      }

      return res.status(200).json({
        answer: responseText,
        mode: 'Local Database Query (Funnel Filter)'
      });
    }

    // 3. HIGH POTENTIAL: "Which stores have high potential?"
    if (qLower.includes('potential') || qLower.includes('high potential') || qLower.includes('medium potential')) {
      const highPotStores = stores.filter(s => {
        const overallHigh = s.potentialLevel === 'high' || s.potentialLevel === 'medium' || s.potential === 'high' || s.potential === 'medium';
        const brandHigh = Object.keys(s.brands || {}).some(k => {
          const b = s.brands[k];
          return b.selling && (b.sales?.potential === 'high' || b.sales?.potential === 'medium');
        });
        return overallHigh || brandHigh;
      });

      let responseText = `### High & Medium Growth Opportunity Showrooms (${highPotStores.length})\n`;
      responseText += `These showrooms display substantial secondary sales parameters and represent primary targets for warranty conversions:\n\n`;

      if (highPotStores.length === 0) {
        responseText += `*No high/medium potential stores identified in the database.*`;
      } else {
        responseText += `| Showroom Name | Overall AMC Potential | Primary Lead Status | Potential Logic / Context |\n`;
        responseText += `| :--- | :--- | :--- | :--- |\n`;
        highPotStores.forEach(s => {
          responseText += `| **${s.name}** | \`${s.potential.toUpperCase()}\` | \`${s.status.toUpperCase()}\` | *${s.potentialReason || 'Sales volumes details'}* |\n`;
        });
      }

      return res.status(200).json({
        answer: responseText,
        mode: 'Local Database Query (Potential Filter)'
      });
    }

    // 4. NEGLECTED STORES: "Which stores have not been visited in 30 days?"
    if (qLower.includes('not been visited') || qLower.includes('visited in') || qLower.includes('30 days') || qLower.includes('neglected') || qLower.includes('last visit')) {
      
      const getDaysSinceLast = (storeId) => {
        const sVisits = visits.filter(v => String(v.storeId) === String(storeId));
        if (sVisits.length === 0) return Infinity;
        const dates = sVisits.map(v => new Date(v.date));
        const maxDate = new Date(Math.max(...dates));
        const timeDiff = Math.abs(new Date() - maxDate);
        return Math.floor(timeDiff / (1000 * 60 * 60 * 24));
      };

      const neglected = stores.map(s => ({
        store: s,
        days: getDaysSinceLast(s._id)
      })).filter(item => item.days === Infinity || item.days > 30);

      // Sort by longest since visit
      neglected.sort((a, b) => b.days - a.days);

      let responseText = `### Showrooms Neglected / Not Visited in >30 Days (${neglected.length})\n`;
      responseText += `The following outlets require field check-ins and operational re-engagement:\n\n`;

      if (neglected.length === 0) {
        responseText += `🎉 *All showrooms have been visited within the last 30 days. Outstanding coverage!*`;
      } else {
        responseText += `| Showroom Name | Days Since Last Visit | Funnel Status | Contact Mobile |\n`;
        responseText += `| :--- | :--- | :--- | :--- |\n`;
        neglected.forEach(item => {
          const daysStr = item.days === Infinity ? '🔴 **Never Visited**' : `⚠️ **${item.days} Days Ago**`;
          responseText += `| **${item.store.name}** | ${daysStr} | \`${item.store.status.toUpperCase()}\` | \`${item.store.ownerContact || 'N/A'}\` |\n`;
        });
      }

      return res.status(200).json({
        answer: responseText,
        mode: 'Local Database Query (Neglected Filter)'
      });
    }

    // 5. DEFAULT FALLBACK RESPONSE: Summary and suggestions
    let fallbackText = `### Helloe Relationaship Manager! 👋\n`;
    fallbackText += `I am your **KhuchCRM AI Assistant**. I can scan our regional MongoDB database to instantly fetch analytics, timelines, contact registers, and status logs.\n\n`;
    fallbackText += `Here is a high-level summary of our territory status:\n`;
    fallbackText += `* **Total Outlets:** \`${stores.length}\` registered showrooms\n`;
    fallbackText += `* **Total CRM Visits:** \`${visits.length}\` touchpoint interaction logs recorded\n`;
    fallbackText += `* **Active Opportunities:** \`${stores.filter(s => s.category === 'active' || s.category === 'onboarded' || s.status === 'onboarded').length}\` active/onboarded dealers, \`${stores.filter(s => s.category === 'alignment_required' || s.category === 'need_help' || s.status === 'interested').length}\` stores needing help or alignment\n\n`;
    fallbackText += `--- \n`;
    fallbackText += `#### 💡 Try Asking Me Relational Questions Like:\n`;
    fallbackText += `1. **"What happened at Verma Electronics?"** (or any other showroom name to check owner profile + complete remarks history)\n`;
    fallbackText += `2. **"Which stores are interested in AMC?"** (shows warm leads pending conversion)\n`;
    fallbackText += `3. **"Which stores have high potential?"** (lists high-potential showroom matrices)\n`;
    fallbackText += `4. **"Which stores have not been visited in 30 days?"** (returns long-neglected outlets)\n`;

    return res.status(200).json({
      answer: fallbackText,
      mode: 'Local Database Query (Dashboard Overview Fallback)'
    });

  } catch (error) {
    res.status(500).json({ message: 'AI processing failed', error: error.message });
  }
};
