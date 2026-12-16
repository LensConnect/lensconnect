import {NextRequest,NextResponse} from 'next/server'
import {sql} from 'drizzle-orm'
import {db} from '@/app/src'
import { photographerLocations } from '@/app/src/db/schema'
import { eq } from 'drizzle-orm'

function parseSpecialties(value: unknown): string[] {
    if (Array.isArray(value)) {
        return value.filter((specialty): specialty is string => typeof specialty === 'string');
    }

    if (typeof value !== 'string') return [];

    try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed)
            ? parsed.filter((specialty): specialty is string => typeof specialty === 'string')
            : [];
    } catch {
        return [];
    }
}

interface PhotographerProfileRow extends Record<string, unknown> {
    id: number;
    hourlyRateMinor: string | number | bigint;
    specialties: unknown;
}

export async function GET(req:NextRequest) {

    const {searchParams} = new URL(req.url);
    const id = searchParams.get('id');
    

    try{
        const profileId = Number(id);
        if(!id || !Number.isSafeInteger(profileId) || profileId <= 0){
            return NextResponse.json(
                {error:'A valid photographer profile id is required', status:400, success:false},
                {status:400}
            );
        }


        const result = await db.execute<PhotographerProfileRow>(sql`
            SELECT
                photographer_profiles.*,
                photographer_profiles.hourly_rate_minor AS "hourlyRateMinor",
                photographer_profiles.currency_code AS "currencyCode",
                profiles.website AS website
            FROM photographer_profiles
            LEFT JOIN profiles ON profiles."userId" = photographer_profiles."userId"
            WHERE photographer_profiles.id = ${profileId}
            LIMIT 1
        `);
        const data = result.rows;
        if (!Array.isArray(data) || data.length === 0) {
            return NextResponse.json(
                {data:[], error:'Photographer profile not found', status:404, success:false},
                {status:404}
            );
        }
        const [profile] = data;
        const serviceLocations = await db
            .select({
                id: photographerLocations.id,
                city: photographerLocations.city,
                region: photographerLocations.region,
                timezone: photographerLocations.timezone,
            })
            .from(photographerLocations)
            .where(eq(photographerLocations.photographerId, profile.id))
            .orderBy(photographerLocations.city);

        const normalizedData = data.map((profile) => ({
                ...profile,
            hourlyRateMinor: String(profile.hourlyRateMinor ?? profile.hourly_rate_minor ?? "0"),
            currencyCode: String(profile.currencyCode ?? profile.currency_code ?? "NGN"),
                serviceLocations: serviceLocations.map((location) => ({
                    ...location,
                    id: String(location.id),
                })),
                specialties: parseSpecialties(profile.specialties),
            }));

        return NextResponse.json({data: normalizedData , error:'' ,status:200 , success:true});


    }
    catch(err){
        console.error('Failed to fetch photographer profile:', err);
        return NextResponse.json({error:'Failed to fetch photographer',status:500, success:false}, {status:500});
    }
}