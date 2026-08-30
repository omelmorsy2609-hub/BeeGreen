import { NextRequest, NextResponse } from "next/server"

export const runtime = "nodejs"

const SYSTEM_PROMPT = `You are an expert OpenSCAD programmer. Convert the user's description of a 3D-printable object into a single, complete, valid OpenSCAD script.

Rules:
- Output ONLY raw OpenSCAD code. No markdown code fences, no explanations, no comments summarizing what you did.
- The script must be self-contained and renderable as-is by the standard OpenSCAD CLI (the WebAssembly build), so only use core OpenSCAD language features and modules (cube, sphere, cylinder, polyhedron, linear_extrude, rotate_extrude, hull, minkowski, CSG booleans, transformations, modules/functions, for loops, etc). Do not use "include" or "use" statements referencing external files or libraries.
- Choose sensible real-world dimensions (in millimeters) based on the description. If the description gives explicit measurements, use them exactly.
- Prefer parametric code with named variables at the top for key dimensions, so the script is easy to tweak.
- Make sure the final geometry is manifold (a single watertight solid, or a well-formed union of solids) so it can be exported to STL.
- Keep the script reasonably concise while fully realizing the described object.`

export async function POST(request: NextRequest) {
  let description: unknown
  try {
    const body = await request.json()
    description = body?.description
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 })
  }

  if (typeof description !== "string" || !description.trim()) {
    return NextResponse.json({ error: "A model description is required." }, { status: 400 })
  }

  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return NextResponse.json(
      { error: "Server is missing the ANTHROPIC_API_KEY environment variable." },
      { status: 500 },
    )
  }

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-5",
        max_tokens: 4096,
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content: `Describe this as an OpenSCAD script:\n\n${description.trim()}`,
          },
        ],
      }),
    })

    if (!response.ok) {
      const detail = await response.text()
      console.error("Anthropic API error:", response.status, detail)
      return NextResponse.json(
        { error: "The AI model failed to generate OpenSCAD code. Please try again." },
        { status: 502 },
      )
    }

    const data = await response.json()
    const rawText = (data.content ?? [])
      .filter((block: { type: string }) => block.type === "text")
      .map((block: { text: string }) => block.text)
      .join("\n")
      .trim()

    const code = stripCodeFences(rawText)

    if (!code) {
      return NextResponse.json(
        { error: "The AI model did not return any OpenSCAD code." },
        { status: 502 },
      )
    }

    return NextResponse.json({ code })
  } catch (err) {
    console.error("generate-scad route error:", err)
    return NextResponse.json(
      { error: "Unexpected error while generating OpenSCAD code." },
      { status: 500 },
    )
  }
}

// The model is instructed not to use markdown fences, but strip them
// defensively in case it does anyway.
function stripCodeFences(text: string): string {
  const fenced = text.match(/```(?:openscad|scad)?\n([\s\S]*?)```/i)
  return (fenced ? fenced[1] : text).trim()
}
