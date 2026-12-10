import { NextRequest, NextResponse } from 'next/server';
import { algoliasearch } from 'algoliasearch';

const appId = process.env.NEXT_PUBLIC_ALGOLIA_APP_ID || '';
const writeKey =
  process.env.ALGOLIA_WRITE_API_KEY ||
  process.env.ALGOLIA_ADMIN_API_KEY ||
  '';
const indexName = process.env.NEXT_PUBLIC_ALGOLIA_INDEX_NAME || '';

interface RatingBreakdown {
  1: number;
  2: number;
  3: number;
  4: number;
  5: number;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const objectID = String(body.objectID || '').trim();
    const selectedStar = Number(body.star);

    if (!objectID || ![1, 2, 3, 4, 5].includes(selectedStar)) {
      return NextResponse.json(
        { error: 'Valid objectID and star rating (1-5) are required.' },
        { status: 400 }
      );
    }

    if (!appId || !writeKey || !indexName) {
      return NextResponse.json(
        { error: 'Missing server Algolia write configuration.' },
        { status: 500 }
      );
    }

    const adminClient = algoliasearch(appId, writeKey);

    // Fetch current product record to compute accurate weighted rating & breakdown
    const existing = (await adminClient.getObject({
      indexName,
      objectID,
    })) as Record<string, unknown>;

    const prevRating =
      typeof existing.rating === 'number' && existing.rating > 0
        ? existing.rating
        : 0;
    const prevCount =
      typeof existing.rating_count === 'number' && existing.rating_count > 0
        ? existing.rating_count
        : prevRating > 0
          ? 1
          : 0;

    const existingBreakdown = (existing.rating_breakdown || {}) as Partial<
      Record<string, number>
    >;

    const breakdown: RatingBreakdown = {
      1: Number(existingBreakdown['1'] || 0),
      2: Number(existingBreakdown['2'] || 0),
      3: Number(existingBreakdown['3'] || 0),
      4: Number(existingBreakdown['4'] || 0),
      5: Number(existingBreakdown['5'] || 0),
    };

    // If product had an initial seed rating without breakdown counts, seed it once
    if (prevCount === 1 && Object.values(breakdown).every((v) => v === 0) && prevRating > 0) {
      const roundedSeed = Math.min(5, Math.max(1, Math.round(prevRating))) as 1 | 2 | 3 | 4 | 5;
      breakdown[roundedSeed] = 1;
    }

    breakdown[selectedStar as 1 | 2 | 3 | 4 | 5] += 1;

    const newCount = prevCount + 1;
    const newRating = Number(
      ((prevRating * prevCount + selectedStar) / newCount).toFixed(1)
    );

    await adminClient.partialUpdateObject({
      indexName,
      objectID,
      attributesToUpdate: {
        rating: newRating,
        rating_count: newCount,
        rating_breakdown: breakdown,
      },
    });

    return NextResponse.json({
      success: true,
      rating: newRating,
      rating_count: newCount,
      rating_breakdown: breakdown,
    });
  } catch (error) {
    console.error('Error updating product rating:', error);
    return NextResponse.json(
      { error: 'Failed to submit rating.' },
      { status: 500 }
    );
  }
}