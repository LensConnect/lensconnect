import { NextResponse, NextRequest } from 'next/server'
import { db } from '@/app/src'
import { eq } from 'drizzle-orm'
import { photographer_profiles, users, profiles, currencies, countries } from '@/app/src/db/schema'
import { minorToMajorString, parseMinorUnits } from '@/lib/money'


export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    const {
      userId,
      fullname,
      email,
      phoneNumber,
      preferredLocale,
      timezone,
      hourlyRateMinor: rawHourlyRateMinor,
      currencyCode: rawCurrencyCode,
      experience,
      specialties,
      bio,
      availability,
      location,
      profile_image_url,
    } = body

    const targetUserId = Number(userId)
    if (!Number.isSafeInteger(targetUserId) || targetUserId <= 0) {
      return NextResponse.json(
        { error: 'A valid userId is required' },
        { status: 400 }
      )
    }

    const [account] = await db
      .select({
        id: users.id,
        fullname: users.fullname,
        email: users.email,
        role: users.role,
        phoneNumber: users.phoneNumber,
        preferredLocale: users.preferredLocale,
        timezone: users.timezone,
      })
      .from(users)
      .where(eq(users.id, targetUserId))
      .limit(1)

    if (!account) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }
    if (account.role !== 'photographer') {
      return NextResponse.json({ error: 'A photographer account is required' }, { status: 403 })
    }

    const accountFullname = typeof fullname === 'string' && fullname.trim()
      ? fullname.trim()
      : account.fullname
    const accountEmail = typeof email === 'string' && email.trim()
      ? email.trim().toLowerCase()
      : account.email
    const accountPhoneNumber = typeof phoneNumber === 'string'
      ? phoneNumber.trim() || null
      : account.phoneNumber
    const accountPreferredLocale = typeof preferredLocale === 'string' && preferredLocale.trim()
      ? preferredLocale.trim()
      : account.preferredLocale
    let accountTimezone = account.timezone
    if (typeof timezone === 'string' && timezone.trim()) {
      try {
        new Intl.DateTimeFormat('en', { timeZone: timezone.trim() }).format()
      } catch {
        return NextResponse.json({ error: 'Time zone must be a valid IANA time zone' }, { status: 400 })
      }
      accountTimezone = timezone.trim()
    }

    const hourlyRateMinor = parseMinorUnits(rawHourlyRateMinor);
    const currencyCode = typeof rawCurrencyCode === 'string' ? rawCurrencyCode.toUpperCase() : 'NGN';
    const [currency] = await db
      .select({ code: currencies.code })
      .from(currencies)
      .where(eq(currencies.code, currencyCode))
      .limit(1);
    if (hourlyRateMinor === null || !currency) {
      return NextResponse.json({ error: 'A valid hourly rate and currency are required' }, { status: 400 });
    }

    await db.transaction(async (transaction) => {
      await transaction.update(users).set({
        fullname: accountFullname,
        email: accountEmail,
        phoneNumber: accountPhoneNumber,
        preferredLocale: accountPreferredLocale,
        timezone: accountTimezone,
        updatedAt: new Date(),
        ...(typeof profile_image_url === 'string' ? { profile_image_url } : {}),
      }).where(eq(users.id, targetUserId))

      const [existingProfile] = await transaction
        .select({ id: profiles.id })
        .from(profiles)
        .where(eq(profiles.userId, targetUserId))
        .limit(1)
      const profileValues = {
        bio: typeof bio === 'string' ? bio : null,
        location: typeof location === 'string' ? location : null,
        ...(typeof profile_image_url === 'string'
          ? { imageUrl: profile_image_url, profile_image_url }
          : {}),
        updatedAt: new Date(),
      }

      if (existingProfile) {
        await transaction.update(profiles).set(profileValues).where(eq(profiles.userId, targetUserId))
      } else {
        await transaction.insert(profiles).values({ userId: targetUserId, ...profileValues })
      }

      const [existingPhotographerProfile] = await transaction
        .select({ id: photographer_profiles.id })
        .from(photographer_profiles)
        .where(eq(photographer_profiles.userId, targetUserId))
        .limit(1)
      const photographerProfileValues = {
        fullname: accountFullname,
        email: accountEmail,
        role: account.role,
        phoneNumber: accountPhoneNumber,
        bio: typeof bio === 'string' ? bio || null : null,
        location: typeof location === 'string' ? location || null : null,
        experience: Number(experience) || 0,
        hourlyRateMinor,
        currencyCode,
        specialties: Array.isArray(specialties) ? specialties : [],
        availability: availability ?? true,
        ...(typeof profile_image_url === 'string' ? { profile_image_url } : {}),
      }

      if (existingPhotographerProfile) {
        await transaction.update(photographer_profiles)
          .set(photographerProfileValues)
          .where(eq(photographer_profiles.userId, targetUserId))
      } else {
        await transaction.insert(photographer_profiles).values({
          userId: targetUserId,
          ...photographerProfileValues,
          portfolio_image_url: [],
        })
      }
    })

    return NextResponse.json(
      { message: 'Profile created successfully' },
      { status: 201 }
    )
  } catch (error) {
    console.error('Profile creation error:', error)
    const message = error instanceof Error ? error.message : 'Profile creation failed'
    return NextResponse.json(
      { error: message },
      { status: 500 }
    )
  }
}



export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const rawUserId = searchParams.get('userId')

    if (!rawUserId) {
      return NextResponse.json(
        { error: 'userId query parameter is required' },
        { status: 400 }
      )
    }

    const targetUserId = Number(rawUserId)
    if (!Number.isSafeInteger(targetUserId) || targetUserId <= 0) {
      return NextResponse.json({ error: 'A valid userId is required' }, { status: 400 })
    }

    const [account] = await db
      .select({
        id: users.id,
        fullname: users.fullname,
        email: users.email,
        role: users.role,
        phoneNumber: users.phoneNumber,
        countryCode: users.countryCode,
        preferredCurrency: users.preferredCurrency,
        preferredLocale: users.preferredLocale,
        timezone: users.timezone,
        legacyBio: users.bio,
        legacyLocation: users.location,
        legacyWebsite: users.website,
        profileImageUrl: users.profile_image_url,
      })
      .from(users)
      .where(eq(users.id, targetUserId))
      .limit(1)

    if (!account) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const [profile] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.userId, targetUserId))
      .limit(1)

    const result = {
      id: account.id,
      fullname: account.fullname,
      email: account.email,
      role: account.role,
      phoneNumber: account.phoneNumber || '',
      countryCode: account.countryCode || '',
      preferredCurrency: account.preferredCurrency || '',
      preferredLocale: account.preferredLocale || '',
      timezone: account.timezone || '',
      bio: profile?.bio ?? account.legacyBio ?? '',
      location: profile?.location ?? account.legacyLocation ?? '',
      website: profile?.website ?? account.legacyWebsite ?? '',
      profile_image_url:
        profile?.profile_image_url ||
        profile?.imageUrl ||
        account.profileImageUrl ||
        '',
    }

    if (account.role === 'photographer') {
      const [photographerProfile] = await db
        .select()
        .from(photographer_profiles)
        .where(eq(photographer_profiles.userId, targetUserId))
        .limit(1)

      const rateMinor = photographerProfile?.hourlyRateMinor ?? BigInt(0)
      const currencyCode = photographerProfile?.currencyCode || 'NGN'
      const portfolioImages = photographerProfile?.portfolio_image_url

      return NextResponse.json({
        result: {
          ...result,
          photographerProfileId: photographerProfile?.id,
          bio: profile?.bio ?? photographerProfile?.bio ?? account.legacyBio ?? '',
          location: profile?.location ?? photographerProfile?.location ?? account.legacyLocation ?? '',
          hourlyRateMinor: String(rateMinor),
          hourlyRate: minorToMajorString(rateMinor, currencyCode),
          hourly_rate: minorToMajorString(rateMinor, currencyCode),
          currencyCode,
          experience: photographerProfile?.experience || 0,
          specialties: photographerProfile?.specialties || [],
          portfolio_url: Array.isArray(portfolioImages) ? portfolioImages[0] || '' : '',
          profile_image_url:
            profile?.profile_image_url ||
            profile?.imageUrl ||
            photographerProfile?.profile_image_url ||
            account.profileImageUrl ||
            '',
          website: profile?.website ?? account.legacyWebsite ?? '',
        },
      }, { status: 200 })
    }

    return NextResponse.json({ result }, { status: 200 })
  } catch (error) {
    console.error('Error fetching profile:', error)
    return NextResponse.json({ error: 'Failed to fetch user profile' }, { status: 500 })
  }
}




export async function PATCH(req: NextRequest) {
  try {
    const body: unknown = await req.json()
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return NextResponse.json({ error: 'Invalid profile update' }, { status: 400 })
    }

    const fields = body as Record<string, unknown>
    const targetUserId = Number(fields.userId)
    if (!Number.isSafeInteger(targetUserId) || targetUserId <= 0) {
      return NextResponse.json({ error: 'A valid userId is required' }, { status: 400 })
    }

    const [account] = await db
      .select({
        id: users.id,
        fullname: users.fullname,
        email: users.email,
        role: users.role,
      })
      .from(users)
      .where(eq(users.id, targetUserId))
      .limit(1)

    if (!account) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const userUpdates: Partial<typeof users.$inferInsert> = {}
    const profileUpdates: Partial<typeof profiles.$inferInsert> = {}
    const photographerUpdates: Partial<typeof photographer_profiles.$inferInsert> = {}
    const hasField = (field: string) => Object.prototype.hasOwnProperty.call(fields, field)

    if (hasField('fullname')) {
      if (typeof fields.fullname !== 'string' || !fields.fullname.trim()) {
        return NextResponse.json({ error: 'Full name is required' }, { status: 400 })
      }
      userUpdates.fullname = fields.fullname.trim()
      photographerUpdates.fullname = fields.fullname.trim()
    }
    if (hasField('email')) {
      if (typeof fields.email !== 'string' || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(fields.email.trim())) {
        return NextResponse.json({ error: 'A valid email address is required' }, { status: 400 })
      }
      userUpdates.email = fields.email.trim().toLowerCase()
      photographerUpdates.email = fields.email.trim().toLowerCase()
    }
    if (hasField('phoneNumber')) {
      if (fields.phoneNumber !== null && typeof fields.phoneNumber !== 'string') {
        return NextResponse.json({ error: 'Phone number must be a string' }, { status: 400 })
      }
      const phoneNumber = typeof fields.phoneNumber === 'string' ? fields.phoneNumber.trim() || null : null
      userUpdates.phoneNumber = phoneNumber
      photographerUpdates.phoneNumber = phoneNumber
    }
    if (hasField('preferredLocale')) {
      if (typeof fields.preferredLocale !== 'string' || !fields.preferredLocale.trim()) {
        return NextResponse.json({ error: 'Preferred locale is required' }, { status: 400 })
      }
      userUpdates.preferredLocale = fields.preferredLocale.trim()
    }
    if (hasField('timezone')) {
      if (typeof fields.timezone !== 'string' || !fields.timezone.trim()) {
        return NextResponse.json({ error: 'A valid time zone is required' }, { status: 400 })
      }
      try {
        new Intl.DateTimeFormat('en', { timeZone: fields.timezone.trim() }).format()
      } catch {
        return NextResponse.json({ error: 'Time zone must be a valid IANA time zone' }, { status: 400 })
      }
      userUpdates.timezone = fields.timezone.trim()
    }
    if (hasField('countryCode')) {
      if (fields.countryCode !== null && (typeof fields.countryCode !== 'string' || !/^[A-Za-z]{2}$/.test(fields.countryCode))) {
        return NextResponse.json({ error: 'Country code must be a two-letter ISO code' }, { status: 400 })
      }
      const countryCode = typeof fields.countryCode === 'string' ? fields.countryCode.toUpperCase() : null
      if (countryCode) {
        const [country] = await db
          .select({ code: countries.code })
          .from(countries)
          .where(eq(countries.code, countryCode))
          .limit(1)
        if (!country) {
          return NextResponse.json({ error: 'Unsupported country code' }, { status: 400 })
        }
      }
      userUpdates.countryCode = countryCode
    }
    if (hasField('preferredCurrency')) {
      if (fields.preferredCurrency !== null && (typeof fields.preferredCurrency !== 'string' || !/^[A-Za-z]{3}$/.test(fields.preferredCurrency))) {
        return NextResponse.json({ error: 'Preferred currency must be a three-letter currency code' }, { status: 400 })
      }
      const preferredCurrency = typeof fields.preferredCurrency === 'string'
        ? fields.preferredCurrency.toUpperCase()
        : null
      if (preferredCurrency) {
        const [currency] = await db
          .select({ code: currencies.code })
          .from(currencies)
          .where(eq(currencies.code, preferredCurrency))
          .limit(1)
        if (!currency) {
          return NextResponse.json({ error: 'Unsupported preferred currency' }, { status: 400 })
        }
      }
      userUpdates.preferredCurrency = preferredCurrency
    }

    for (const field of ['bio', 'location', 'website'] as const) {
      if (hasField(field)) {
        if (fields[field] !== null && typeof fields[field] !== 'string') {
          return NextResponse.json({ error: `${field} must be a string` }, { status: 400 })
        }
        profileUpdates[field] = typeof fields[field] === 'string' ? fields[field].trim() : null
        if (field === 'bio' || field === 'location') {
          photographerUpdates[field] = typeof fields[field] === 'string' ? fields[field].trim() || null : null
        }
      }
    }

    if (hasField('profile_image_url') || hasField('imageUrl')) {
      const rawImageUrl = hasField('profile_image_url') ? fields.profile_image_url : fields.imageUrl
      if (rawImageUrl !== null && typeof rawImageUrl !== 'string') {
        return NextResponse.json({ error: 'Profile image URL must be a string' }, { status: 400 })
      }
      const imageUrl = typeof rawImageUrl === 'string' ? rawImageUrl.trim() || null : null
      profileUpdates.profile_image_url = imageUrl
      profileUpdates.imageUrl = imageUrl
      userUpdates.profile_image_url = imageUrl
      photographerUpdates.profile_image_url = imageUrl
    }

    if (account.role === 'photographer') {
      if (hasField('experience')) {
        const experience = fields.experience === '' || fields.experience === null ? 0 : Number(fields.experience)
        if (!Number.isSafeInteger(experience) || experience < 0) {
          return NextResponse.json({ error: 'Experience must be a non-negative whole number' }, { status: 400 })
        }
        photographerUpdates.experience = experience
      }
      if (hasField('hourlyRateMinor')) {
        const amount = parseMinorUnits(fields.hourlyRateMinor)
        if (amount === null) {
          return NextResponse.json({ error: 'hourlyRateMinor must be a non-negative integer string' }, { status: 400 })
        }
        photographerUpdates.hourlyRateMinor = amount
      }
      if (hasField('currencyCode')) {
        if (typeof fields.currencyCode !== 'string') {
          return NextResponse.json({ error: 'Currency code is required' }, { status: 400 })
        }
        photographerUpdates.currencyCode = fields.currencyCode.toUpperCase()
        if (!hasField('hourlyRateMinor')) {
          return NextResponse.json(
            { error: 'Update the hourly rate amount when changing its currency; amounts are never converted automatically' },
            { status: 400 },
          )
        }
      }
      if (hasField('specialties')) {
        if (!Array.isArray(fields.specialties) || !fields.specialties.every((item) => typeof item === 'string')) {
          return NextResponse.json({ error: 'Specialties must be an array of strings' }, { status: 400 })
        }
        photographerUpdates.specialties = fields.specialties
      }
      if (hasField('availability')) {
        if (typeof fields.availability !== 'boolean') {
          return NextResponse.json({ error: 'Availability must be a boolean' }, { status: 400 })
        }
        photographerUpdates.availability = fields.availability
      }
      if (hasField('portfolio_image_url')) {
        if (!Array.isArray(fields.portfolio_image_url) || !fields.portfolio_image_url.every((item) => typeof item === 'string')) {
          return NextResponse.json({ error: 'Portfolio images must be an array of URLs' }, { status: 400 })
        }
        photographerUpdates.portfolio_image_url = fields.portfolio_image_url
      }

      if (photographerUpdates.currencyCode) {
        const [currency] = await db
          .select({ code: currencies.code })
          .from(currencies)
          .where(eq(currencies.code, photographerUpdates.currencyCode))
          .limit(1)
        if (!currency) {
          return NextResponse.json({ error: 'Unsupported currency code' }, { status: 400 })
        }
      }
    }

    if (
      Object.keys(userUpdates).length === 0 &&
      Object.keys(profileUpdates).length === 0 &&
      Object.keys(photographerUpdates).length === 0
    ) {
      return NextResponse.json({ error: 'No valid fields provided to update' }, { status: 400 })
    }

    await db.transaction(async (transaction) => {
      if (Object.keys(userUpdates).length > 0) {
        userUpdates.updatedAt = new Date()
        await transaction.update(users).set(userUpdates).where(eq(users.id, targetUserId))
      }

      if (Object.keys(profileUpdates).length > 0) {
        profileUpdates.updatedAt = new Date()
        const [existingProfile] = await transaction
          .select({ id: profiles.id })
          .from(profiles)
          .where(eq(profiles.userId, targetUserId))
          .limit(1)
        if (existingProfile) {
          await transaction.update(profiles).set(profileUpdates).where(eq(profiles.userId, targetUserId))
        } else {
          await transaction.insert(profiles).values({ userId: targetUserId, ...profileUpdates })
        }
      }

      if (account.role === 'photographer' && Object.keys(photographerUpdates).length > 0) {
        const [existingPhotographerProfile] = await transaction
          .select({ id: photographer_profiles.id })
          .from(photographer_profiles)
          .where(eq(photographer_profiles.userId, targetUserId))
          .limit(1)

        if (existingPhotographerProfile) {
          await transaction.update(photographer_profiles)
            .set(photographerUpdates)
            .where(eq(photographer_profiles.userId, targetUserId))
        } else {
          await transaction.insert(photographer_profiles).values({
            userId: targetUserId,
            fullname: typeof userUpdates.fullname === 'string' ? userUpdates.fullname : account.fullname,
            email: typeof userUpdates.email === 'string' ? userUpdates.email : account.email,
            role: 'photographer',
            experience: 0,
            hourlyRateMinor: BigInt(0),
            currencyCode: 'NGN',
            specialties: [],
            availability: true,
            ...photographerUpdates,
          })
        }
      }
    })

    return NextResponse.json({
      message: 'Profile updated successfully ',
      success: true
    }, { status: 200 });

  } catch (error) {
    console.error('Profile update error:', error);
    const message = error instanceof Error ? error.message : 'Failed to update profile';
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}