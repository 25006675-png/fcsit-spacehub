interface VenueSummary {
  venue_id: number;
  venue_name: string;
  block: string;
  venue_type: string;
  seating_capacity: number;
  status: string;
  lead_time_rule: number;
  equipment: { item_name: string; quantity: number; condition_status: string }[];
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10);
}

async function callGemini(prompt: string): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const models = ['gemini-3.5-flash-lite', 'gemini-3-flash-preview', 'gemini-2.5-flash-lite'];
  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 700,
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error(`Gemini API error (${model}):`, res.status, errText);
      continue;
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (text) return text;
  }
  return null;
}

export async function recommendVenuesWithAI(query: string, venues: VenueSummary[]) {
  const available = venues.filter((v) => v.status === 'available');
  const catalogText = available
    .map(
      (v) =>
        `- [ID:${v.venue_id}] ${v.venue_name} (${v.block}, ${v.venue_type}, Capacity: ${v.seating_capacity}, Lead time: ${v.lead_time_rule} days) | Equipment: ${v.equipment.map((e) => `${e.item_name} x${e.quantity}`).join(', ')}`
    )
    .join('\n');

  const prompt = `You are the FCSIT SpaceHub Venue Assistant at Faculty of Computer Science & Information Technology, Universiti Malaya.
A student/organizer asks: "${query}"

Here are the live available FCSIT venues (Blocks A & B only):
${catalogText}

Respond in clean, concise bullet points recommending the top 2-3 most suitable venues from the list above. Mention exact seating capacity, block, key matching equipment, and whether a Proposal PDF (3-day lead time) or instant Discussion Cube booking applies. Keep it under 160 words.`;

  const aiText = await callGemini(prompt);
  if (aiText) {
    return { recommendation: aiText, poweredBy: 'gemini' as const };
  }

  // Deterministic smart fallback when GEMINI_API_KEY is not set
  const numMatch = query.match(/\b(\d{1,3})\b/);
  const neededCap = numMatch ? parseInt(numMatch[1], 10) : 0;
  const lower = query.toLowerCase();
  const scored = available
    .map((v) => {
      let score = 0;
      if (neededCap > 0 && v.seating_capacity >= neededCap) score += 30 - Math.min(25, Math.abs(v.seating_capacity - neededCap) / 10);
      if (lower.includes('block a') && v.block === 'Block A') score += 15;
      if (lower.includes('block b') && v.block === 'Block B') score += 15;
      if ((lower.includes('study') || lower.includes('group') || lower.includes('cube') || lower.includes('meeting')) && v.venue_type === 'Discussion Cube') score += 25;
      if ((lower.includes('lab') || lower.includes('coding') || lower.includes('workshop') || lower.includes('ai') || lower.includes('gpu')) && v.venue_type === 'Computer Lab') score += 25;
      if ((lower.includes('hackathon') || lower.includes('ceremony') || lower.includes('assembly')) && v.venue_type === 'Auditorium') score += 25;
      if ((lower.includes('talk') || lower.includes('seminar') || lower.includes('lecture')) && v.venue_type === 'Lecture Hall') score += 20;
      return { v, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const lines = scored.map(
    ({ v }) =>
      `• **${v.venue_name}** (${v.block} · ${v.venue_type} · ${v.seating_capacity} seats) — ${
        v.lead_time_rule === 0 ? 'Instant Discussion Cube booking (no proposal PDF required).' : `${v.lead_time_rule}-day lead time + Proposal PDF required.`
      } Equipment: ${v.equipment.map((e) => e.item_name).slice(0, 3).join(', ')}.`
  );

  return {
    recommendation: `Recommended FCSIT venues based on your criteria:\n\n${lines.join('\n')}`,
    poweredBy: 'local-rules' as const,
  };
}

export async function assistReviewWithAI(booking: {
  booking_ref: string;
  event_title?: string;
  organization_name?: string;
  purpose?: string;
  expected_attendees?: number;
  venue_name: string;
  block: string;
  seating_capacity: number;
  booking_date: string;
  start_time: string;
  end_time: string;
  booking_type: string;
  proposal_filename?: string;
  equipment_requested?: string;
}) {
  const utilization = booking.expected_attendees
    ? Math.round((booking.expected_attendees / booking.seating_capacity) * 100)
    : null;

  const prompt = `You are assisting a Faculty Venue Administrator (Venue PIC) at FCSIT, Universiti Malaya reviewing a venue booking request.
Booking Details:
- Ref: ${booking.booking_ref}
- Type: ${booking.booking_type}
- Event: ${booking.event_title || 'Discussion Cube Study Reservation'} (${booking.organization_name || 'Individual Student'})
- Purpose: ${booking.purpose || 'Academic study'}
- Venue: ${booking.venue_name} (${booking.block}), Capacity: ${booking.seating_capacity}
- Expected Attendees: ${booking.expected_attendees || 'N/A'} (${utilization !== null ? `${utilization}% capacity` : 'N/A'})
- Schedule: ${booking.booking_date} from ${booking.start_time} to ${booking.end_time}
- Equipment Requested: ${booking.equipment_requested || 'None specified'}
- Proposal PDF: ${booking.proposal_filename || 'Not required'}

Provide:
1. A 2-sentence compliance & suitability assessment.
2. One suggested concise Approval remark the Venue PIC can copy.
3. One suggested Revision/Rejection remark if clarification is needed.
Keep total length under 140 words.`;

  const aiText = await callGemini(prompt);
  if (aiText) {
    return { analysis: aiText, poweredBy: 'gemini' as const };
  }

  return {
    analysis: `**Compliance Check:** ${booking.venue_name} (${booking.seating_capacity} seats) is well-matched${
      utilization !== null ? ` at ${utilization}% occupancy` : ''
    } for ${booking.booking_date} (${booking.start_time}–${booking.end_time}). ${
      booking.proposal_filename ? `Proposal PDF (${booking.proposal_filename}) is attached.` : 'No proposal PDF required for study cube.'
    }\n\n**Suggested Approval Remark:** Approved. Venue and requested AV equipment are confirmed for ${booking.booking_date} (${booking.start_time}–${booking.end_time}). Please ensure the room is left tidy.\n\n**Suggested Rejection Remark:** Please revise your proposal with faculty advisor endorsement and updated equipment list before resubmitting.`,
    poweredBy: 'local-rules' as const,
  };
}
