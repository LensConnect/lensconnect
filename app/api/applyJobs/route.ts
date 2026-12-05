import {NextResponse, NextRequest} from "next/server"
import {db} from '@/app/src'
import { sql } from "drizzle-orm";
import { and, eq } from "drizzle-orm";
import {cookies} from "next/headers"
import { verifyToken, SessionPayload } from "@/lib/auth";
import { job_applications, jobpost, photographer_profiles } from "@/app/src/db/schema";
import { db as database } from "@/app/src";
import { parseMinorUnits } from "@/lib/money";


interface applications{
    id:string;
    jobId:string;
    photographerId:string;
    bidAmount:number;
    status:string;
    isRead:boolean;
}

export const POST = async(req: NextRequest,) =>{
    const body = await req.json();
    const { jobId, message, bidAmountMinor: rawBidAmountMinor, currencyCode } = body;

    try {
        const taken = (await cookies()).get("session")?.value;
        const session: SessionPayload | null = taken ? await verifyToken(taken) : null;

        if(!session){
            return NextResponse.json({
                error: 'Unauthorized',
            }, {status: 401})
        }

        const userIdNum = Number(session.id);
        if (Number.isNaN(userIdNum)) {
            return NextResponse.json(
                { error: 'Invalid user id' },
                { status: 400 }
            );
        }

        const jobIdNum = Number(jobId);
        const bidAmountMinor = parseMinorUnits(rawBidAmountMinor);
        if (!Number.isSafeInteger(jobIdNum) || jobIdNum <= 0 || bidAmountMinor === null || bidAmountMinor <= BigInt(0)) {
            return NextResponse.json({ error: "A valid bid amount and job id are required" }, { status: 400 });
        }

        const [photographer] = await database
            .select({ id: photographer_profiles.id })
            .from(photographer_profiles)
            .where(eq(photographer_profiles.userId, userIdNum))
            .limit(1);
        if (!photographer) {
            return NextResponse.json({ error: "Photographer profile not found" }, { status: 404 });
        }

        const [job] = await database
            .select({ id: jobpost.id, currencyCode: jobpost.currencyCode })
            .from(jobpost)
            .where(eq(jobpost.id, jobIdNum))
            .limit(1);
        if (!job) {
            return NextResponse.json({
                error: 'Job not found',
            }, {status: 404})
        }

        if (typeof currencyCode !== "string" || currencyCode.toUpperCase() !== job.currencyCode) {
            return NextResponse.json({ error: "Bid currency must match the job currency" }, { status: 400 });
        }

        const [existingApplication] = await database
            .select({ id: job_applications.id })
            .from(job_applications)
            .where(and(
                eq(job_applications.jobId, jobIdNum),
                eq(job_applications.photographerId, photographer.id),
            ))
            .limit(1);

        if (existingApplication) {
            return NextResponse.json({
                error: 'You have already applied for this job',
            }, {status: 400})
        }

        await database.insert(job_applications).values({
            jobId: jobIdNum,
            photographerId: photographer.id,
            message,
            bidAmountMinor,
            currencyCode: job.currencyCode,
        });

        return NextResponse.json({message:'Job applied successfully'})
    } catch (error) {
        console.error('Error applying for job', error)
        return NextResponse.json({error: 'Failed to apply for job'}, {status: 500})
    }
}


export async function GET(req: NextRequest) {
    try {
        const token = (await cookies()).get("session")?.value;
        const session: SessionPayload | null = token ? await verifyToken(token) : null;

        if (!session) {
            return NextResponse.json({
                error: 'Unauthorized',
            }, { status: 401 });
        }

        const userIdNum = Number(session.id);
        if (Number.isNaN(userIdNum)) {
            return NextResponse.json(
                { error: 'Invalid user id' },
                { status: 400 }
            );
        }
        const [photographer] = await database
            .select({ id: photographer_profiles.id })
            .from(photographer_profiles)
            .where(eq(photographer_profiles.userId, userIdNum))
            .limit(1);
        if (!photographer) {
            return NextResponse.json({ error: "Photographer profile not found" }, { status: 404 });
        }

        const { searchParams } = new URL(req.url);
        const jobId = searchParams.get('jobId');

        if (jobId) {
            const jobIdNum = Number(jobId);
            if (!Number.isSafeInteger(jobIdNum) || jobIdNum <= 0) {
                return NextResponse.json({ error: "Invalid job id" }, { status: 400 });
            }
            const [job] = await database
                .select({ id: jobpost.id })
                .from(jobpost)
                .where(eq(jobpost.id, jobIdNum))
                .limit(1);
            if (!job) {
                return NextResponse.json({
                    error: 'Job not found',
                }, { status: 404 });
            }

            const [application] = await database
                .select()
                .from(job_applications)
                .where(and(
                    eq(job_applications.jobId, jobIdNum),
                    eq(job_applications.photographerId, photographer.id),
                ))
                .limit(1);

            if (!application) {
                return NextResponse.json({ error: 'No application found for this job' }, { status: 404 });
            }

            return NextResponse.json({
                message: "Application fetched successfully",
                application: {
                    ...application,
                    id: String(application.id),
                    jobId: String(application.jobId),
                    photographerId: String(application.photographerId),
                    bidAmountMinor: application.bidAmountMinor?.toString() ?? null,
                },
            });
        }

        const [rows]: any = await db.execute(sql`
            SELECT 
                ja.id,
                ja.jobId,
                ja.photographerId,
                ja.message,
                ja.bid_amount_minor,
                ja.currency_code,
                ja.job_application_status AS status,
                ja.isRead,
                ja.created_at,
                jp.id AS job_id,
                jp.clientId AS job_clientId,
                jp.title AS job_title,
                jp.description AS job_description,
                jp.location AS job_location,
                jp.category AS job_category,
                jp.date AS job_date,
                jp.duration_hours AS job_duration_hours,
                jp.total_price_minor AS job_total_price_minor,
                jp.currency_code AS job_currency_code,
                jp.status AS job_status,
                jp.created_at AS job_createdAt
            FROM job_applications ja
            LEFT JOIN jobpost jp ON ja.jobId = jp.id
            WHERE ja.photographerId = ${photographer.id}
            ORDER BY ja.created_at DESC
        `);

        const applications = (rows || []).map((row: any) => ({
            id: String(row.id),
            jobId: String(row.jobId),
            photographerId: String(row.photographerId),
            message: row.message,
            bidAmountMinor: row.bid_amount_minor === null ? null : String(row.bid_amount_minor),
            currencyCode: row.currency_code,
            status: row.status,
            isRead: Boolean(row.isRead),
            created_at: row.created_at,
            jobs: row.job_id ? {
                id: String(row.job_id),
                clientId: String(row.job_clientId),
                title: row.job_title,
                description: row.job_description,
                location: row.job_location,
                category: row.job_category,
                date: row.job_date,
                durationHours: Number(row.job_duration_hours) || 0,
                totalPriceMinor: String(row.job_total_price_minor),
                currencyCode: row.job_currency_code,
                status: row.job_status,
                createdAt: row.job_createdAt,
            } : null,
        }));

        return NextResponse.json(applications);
    } catch (error) {
        console.error('Error fetching applications', error);
        return NextResponse.json({ error: 'Failed to fetch applications' }, { status: 500 });
    }
}
