import { db } from '@/app/src'
import { NextRequest, NextResponse } from 'next/server'
import { sql } from 'drizzle-orm'
import { parseNaturalLanguageQuery } from '@/lib/aiSearchParser';
import { parseMajorToMinor } from '@/lib/money';


export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userNaturalLanguagePrompt } = body;

    // 1. Fetch filters securely from our clean utility
    const filters = await parseNaturalLanguageQuery(userNaturalLanguagePrompt);

    if (!filters) {
      return NextResponse.json({ success: false, error: 'Failed to process query' }, { status: 400 });
    }

    const whereClauses = [];

    // 2. Keyword/Bio Mapping
    if (filters.searchQuery) {
      whereClauses.push(sql`(fullname ILIKE ${`%${filters.searchQuery}%`} OR bio ILIKE ${`%${filters.searchQuery}%`})`);
    }

    // 3. Location Checking
    if (filters.location) {
      whereClauses.push(sql`location ILIKE ${`%${filters.location}%`}`);
    }

    // 4. Specialties Array Evaluation for PostgreSQL JSONB
    if (filters.selectedSpecialties && filters.selectedSpecialties.length > 0) {
      const specialtyConditions = filters.selectedSpecialties.map(
        (spec: string) => sql`specialties @> ${JSON.stringify([spec])}::jsonb`
      );
      whereClauses.push(sql.join(specialtyConditions, sql` OR `));
    }

    // Budget filters are interpreted as NGN because no FX conversion is applied.
    if (filters.minPrice != null || filters.maxPrice != null) {
      whereClauses.push(sql`currency_code = 'NGN'`);
      if (filters.minPrice != null) {
        const minimumMinor = parseMajorToMinor(String(filters.minPrice), 2);
        if (minimumMinor === null) {
          return NextResponse.json({ success: false, error: 'Invalid minimum price' }, { status: 400 });
        }
        whereClauses.push(sql`hourly_rate_minor >= ${minimumMinor.toString()}`);
      }

      if (filters.maxPrice != null) {
        const maximumMinor = parseMajorToMinor(String(filters.maxPrice), 2);
        if (maximumMinor === null) {
          return NextResponse.json({ success: false, error: 'Invalid maximum price' }, { status: 400 });
        }
        whereClauses.push(sql`hourly_rate_minor <= ${maximumMinor.toString()}`);
      }
    }

    const finalWhereChunk = whereClauses.length > 0 ? sql.join(whereClauses, sql` AND `) : sql`1 = 1`;

    // 6. Safe Sorting Metric Execution (Avoiding missing rating field crash)
    let orderByChunk = sql`id DESC`;
    if (filters.sortBy === 'price_asc') orderByChunk = sql`currency_code ASC, hourly_rate_minor ASC`;
    if (filters.sortBy === 'price_desc') orderByChunk = sql`currency_code ASC, hourly_rate_minor DESC`;

    // 7. Formulate Query
    const query = sql`
      SELECT * FROM photographer_profiles 
      WHERE ${finalWhereChunk}
      ORDER BY ${orderByChunk}
    `;

    const result = await db.execute(query);
    const rawRows = (result as any).rows || result;

    // Send everything back cleanly to update both the cards and the sidebar layout filters
    const data = (rawRows as Record<string, unknown>[]).map((row) => ({
      ...row,
      hourly_rate_minor: String(row.hourly_rate_minor),
    }));
    return NextResponse.json({ success: true, data, filters });

  } catch (err) {
    console.error('AI-Enhanced API Route Error:', err);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}
