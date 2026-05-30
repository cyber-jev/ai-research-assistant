import { NextRequest, NextResponse } from "next/server";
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

function simpleEmbedding(text: string): number[] {
  const embedding = new Array(384).fill(0);
  const normalized = text.toLowerCase();
  for (let i = 0; i < normalized.length; i++) {
    const charCode = normalized.charCodeAt(i);
    embedding[charCode % 384] += 1;
  }
  const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
  return magnitude > 0 ? embedding.map(val => val / magnitude) : embedding;
}

export async function POST(request: NextRequest) {
  try {
    const { question, sessionId, history } = await request.json();

    // Generate embedding for the question
    const questionEmbedding = simpleEmbedding(question);

    // Find relevant chunks using vector similarity
    const { data: relevantChunks, error } = await supabase.rpc("match_chunks", {
      query_embedding: questionEmbedding,
      match_session_id: sessionId,
      match_count: 5,
    });

    if (error) throw error;

    // Build context from relevant chunks
    const context = relevantChunks
      ?.map((chunk: { content: string; source_title: string; source_url: string }) =>
        `[${chunk.source_title}](${chunk.source_url})\n${chunk.content}`
      )
      .join("\n\n") || "";

    // Generate response with context
    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "system",
          content: `You are an expert research assistant with access to research data. 
            Answer questions based on the provided context. Always cite sources when referencing specific information.
            If the answer isn't in the context, say so and provide general knowledge.
            Use markdown formatting for clarity.

            Research Context:
            ${context}`,
        },
        ...history,
        { role: "user", content: question },
      ],
    });

    const answer = completion.choices[0].message.content;
    return NextResponse.json({ answer });

  } catch (error) {
    console.error("Chat error:", error);
    return NextResponse.json(
      { error: "Chat failed: " + (error as Error).message },
      { status: 500 }
    );
  }
}