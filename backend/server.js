import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fetch from "node-fetch";
import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";
import csvParser from "csv-parser";
import { load } from "cheerio"; // <-- fixed import

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Supabase client
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

// Outreach message generator
function generateMessage(businessName, website, problem) {
  return `Hi ${businessName} team,

I came across your website (${website}) and noticed that ${problem}.

Issues like this can make it harder for customers to find and trust your business online. We help businesses quickly fix these kinds of problems and improve their online presence.

Would you be open to a quick conversation about this?

Best regards`;
}

// Save lead to Supabase
async function saveLead({ businessName, website, email, problem }) {
  const aiMessage = generateMessage(businessName, website, problem);

  const { data, error } = await supabase
    .from("leads")
    .insert([{ business_name: businessName, website, email, problem, ai_message: aiMessage }]);

  if (error) console.error("Failed to save lead:", businessName, error);
  else console.log("Saved lead:", businessName, email);
}

// Extract email from website
async function extractEmailFromWebsite(url) {
  if (!url) return "";
  try {
    const res = await fetch(url, { timeout: 5000 });
    const html = await res.text();
    const $ = load(html); // <-- use load from cheerio
    const mailto = $("a[href^='mailto:']").attr("href");
    if (mailto) return mailto.replace("mailto:", "");
  } catch (err) {
    console.error("Failed to fetch website:", url, err.message);
  }
  return "";
}

// Discover businesses from CSV
app.get("/discover", async (req, res) => {
  const csvFilePath = path.join(process.cwd(), "businesses.csv");
  const businesses = [];

  try {
    fs.createReadStream(csvFilePath)
      .pipe(csvParser())
      .on("data", async (row) => {
        const businessName = row.name;
        const website = row.website || "";
        const email = await extractEmailFromWebsite(website);
        const problem = "No SEO / weak online presence";

        await saveLead({ businessName, website, email, problem });

        businesses.push({ businessName, website, email, problem });
      })
      .on("end", () => {
        console.log("CSV processing finished");
        res.json({ businesses });
      });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to process CSV" });
  }
});

// Manual endpoints remain unchanged...
app.post("/generate", async (req, res) => {
  const { businessName, website, problem } = req.body;
  const message = generateMessage(businessName, website, problem);
  res.json({ message });
});

app.post("/leads", async (req, res) => {
  const { businessName, website, email, problem } = req.body;
  try {
    await saveLead({ businessName, website, email, problem });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to save lead" });
  }
});

app.listen(5000, () => console.log("Backend running on port 5000"));