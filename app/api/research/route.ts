import { NextRequest, NextResponse } from "next/server";
import { tavily } from "@tavily/core";
import { createClient } from "@supabase/supabase-js";
import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// const supabase = createClient(
//   process.env.NEXT_PUBLIC_SUPABASE_URL!,
//   process.env.SUPABASE_SERVICE_ROLE_KEY!
// );

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
    global: {
      headers: {
        apikey: process.env.SUPABASE_SERVICE_ROLE_KEY!,
      },
    },
  }
);

const tavilyClient = tavily({ apiKey: process.env.TAVILY_API_KEY! });

// Simple text chunking
function chunkText(text: string, chunkSize: number = 500): string[] {
  const words = text.split(" ");
  const chunks: string[] = [];
  let current = "";

  for (const word of words) {
    if ((current + " " + word).length > chunkSize && current) {
      chunks.push(current.trim());
      current = word;
    } else {
      current += " " + word;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

// Simple embedding using character-level features
function simpleEmbedding(text: string): number[] {
  const embedding = new Array(384).fill(0);
  const normalized = text.toLowerCase();
  
  for (let i = 0; i < normalized.length; i++) {
    const charCode = normalized.charCodeAt(i);
    embedding[charCode % 384] += 1;
  }
  
  // Normalize
  const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
  return magnitude > 0 ? embedding.map(val => val / magnitude) : embedding;
}

export async function POST(request: NextRequest) {
  try {
    const { query } = await request.json();

    // 1. Search the web with Tavily
    const searchResults = await tavilyClient.search(query, {
      maxResults: 5,
      includeAnswer: true,
    });

    // 2. Create research session
    const { data: session, error: sessionError } = await supabase
      .from("research_sessions")
      .insert({ title: query.slice(0, 100), query })
      .select()
      .single();

    if (sessionError) throw sessionError;

    // 3. Process and store results with embeddings
    for (const result of searchResults.results) {
      const content = `${result.title}\n\n${result.content}`;
      const chunks = chunkText(content);

      for (const chunk of chunks) {
        const embedding = simpleEmbedding(chunk);
        await supabase.from("research_chunks").insert({
          session_id: session.id,
          content: chunk,
          source_url: result.url,
          source_title: result.title,
          embedding: JSON.stringify(embedding),
        });
      }
    }

    // 4. Generate AI summary
    const sourcesText = searchResults.results
      .map((r, i) => `Source ${i + 1}: ${r.title}\n${r.content}`)
      .join("\n\n");

    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "system",
          content: `You are an expert research assistant. Analyze the provided sources and give a comprehensive, well-structured research summary. Always cite sources by number. Use markdown formatting with headers, bullet points, and bold text for clarity.`,
        },
        {
          role: "user",
          content: `Research query: "${query}"\n\nSources:\n${sourcesText}\n\nProvide a comprehensive research summary with key findings, insights, and cite your sources.`,
        },
      ],
    });

    const summary = completion.choices[0].message.content;

    return NextResponse.json({
      sessionId: session.id,
      summary,
      sources: searchResults.results.map(r => ({
        title: r.title,
        url: r.url,
      })),
    });

  } catch (error) {
    console.error("Research error:", error);
    return NextResponse.json(
      { error: "Research failed: " + (error as Error).message },
      { status: 500 }
    );
  }
}