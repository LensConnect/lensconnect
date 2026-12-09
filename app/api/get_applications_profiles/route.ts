import { NextResponse, NextRequest } from 'next/server'
import { db } from '@/app/src'
import { job_applications, jobpost } from '@/app/src/db/schema'
import { sql } from 'drizzle-orm'


export async function GET(req: NextRequest) {

    const { searchParams } = new URL(req.url);
    const jobId = searchParams.get("jobId");




    try {

       
        const result = await db.execute(sql`
  SELECT 
    -- Columns from job_applications
    job_applications.id AS application_id, 
    job_applications.jobId,
    job_applications.photographerId, 
    job_applications.message, 
    job_applications.bid_amount_minor AS bidAmountMinor,
    job_applications.currency_code AS currencyCode,
    job_applications.job_application_status AS status,
    job_applications.created_at,
    
    -- Columns from photographer_profiles
    photographer_profiles.id AS profileId,
    photographer_profiles.fullname,
    photographer_profiles.hourly_rate_minor AS hourlyRateMinor,
    photographer_profiles.currency_code AS hourlyRateCurrencyCode,
    photographer_profiles.location,
    photographer_profiles.bio, 
    photographer_profiles.specialties
  FROM job_applications 
  INNER JOIN photographer_profiles 
    ON job_applications.photographerId = photographer_profiles.id 
  WHERE job_applications.jobId = ${jobId || ''}
`);
                const job_applications_table_rows = Array.isArray(result)
                    ? result[0]?.rows ?? []
                    : result.rows;



       



        const rows = job_applications_table_rows.map((row: Record<string, unknown>) => ({
            ...row,
            bidAmountMinor: row.bidAmountMinor === null ? null : String(row.bidAmountMinor),
            hourlyRateMinor: String(row.hourlyRateMinor),
        }));

        return NextResponse.json(rows || [])
    } catch (error) {
        console.error('Error fetching applications', error)
        return NextResponse.json({ error: 'Failed to fetch applications' }, { status: 500 })
    }

}


export async  function PATCH(req:NextRequest){

    const body = await req.json();
    const {status} = body;


    const {searchParams} = new URL(req.url);
    const jobId = searchParams.get("jobId");


    try {

        

        
if (!jobId) {
            return NextResponse.json({ error: 'Missing jobId parameter' }, { status: 400 });
        }
        if (!status) {
            return NextResponse.json({ error: 'Missing status value in request body' }, { status: 400 });
        }

       await db.execute(sql`
  UPDATE job_applications 
  SET job_application_status = ${status || ''}
  WHERE jobId = ${jobId || ''}
`);

      return NextResponse.json({message: 'Updated successfully',status:200 , success:true})
    } catch (error) {
        console.error('Error updating application', error)
        return NextResponse.json({ error: 'Failed to update application' }, { status: 500 })
    }
    
    
}
