-- Idempotent seed of Marc's 8 Gainesville rental properties from the Wix audit.
-- Photos and video files are imported separately into R2; this seed records
-- the intended video object keys for the 7 properties that have walkthroughs.

INSERT OR IGNORE INTO properties (
  slug, name, address, zillow_url, notes, published, sort_order, video_r2_key
) VALUES
  (
    'sunrise',
    'Sunrise',
    '7815 SW 19th Place, Gainesville, FL 32607',
    'https://www.zillow.com/homedetails/7815-SW-19th-Pl-Gainesville-FL-32607/42719679_zpid/?view=public',
    NULL,
    1,
    1,
    'properties/sunrise/video.mp4'
  ),
  (
    'eagle-point-8819',
    'Eagle Point',
    '8819 NW 9th Place, Gainesville, FL 32606',
    'https://www.zillow.com/homedetails/8819-NW-9th-Pl-Gainesville-FL-32606/42712859_zpid/?view=public',
    NULL,
    1,
    2,
    'properties/eagle-point-8819/video.mp4'
  ),
  (
    'evans',
    'Evans (Haile Plantation)',
    '5508 SW 88th Court, Gainesville, FL 32608',
    'https://www.zillow.com/homedetails/5508-SW-88th-Ct-Gainesville-FL-32608/42720946_zpid/?view=public',
    NULL,
    1,
    3,
    'properties/evans/video.mp4'
  ),
  (
    'mentone',
    'Mentone',
    '6823 SW 83rd Ter, Gainesville, FL 32608',
    'https://www.zillow.com/homedetails/6823-SW-83rd-Ter-Gainesville-FL-32608/55097671_zpid/?view=public',
    'Mailbox #2. This neighborhood has a pool, tennis courts and playground.',
    1,
    4,
    'properties/mentone/video.mp4'
  ),
  (
    'reserve',
    'Reserve',
    '7525 SW 22nd Ave, Gainesville, FL 32607',
    'https://www.zillow.com/homedetails/7525-SW-22nd-Ave-Gainesville-FL-32607/42719005_zpid/?view=public',
    NULL,
    1,
    5,
    'properties/reserve/video.mp4'
  ),
  (
    'eagle-point-934',
    'Eagle Point',
    '934 NW 87th Drive, Gainesville, FL 32606',
    'https://www.zillow.com/homedetails/934-NW-87th-Dr-Gainesville-FL-32606/42712863_zpid/?view=public',
    'Mailbox 4',
    1,
    6,
    'properties/eagle-point-934/video.mp4'
  ),
  (
    'portofino',
    'Portofino',
    '6529 SW 20th Lane, Gainesville, FL 32607',
    'https://www.zillow.com/homedetails/6529-SW-20th-Ln-Gainesville-FL-32607/82056549_zpid/?view=public',
    NULL,
    1,
    7,
    'properties/portofino/video.mp4'
  ),
  (
    'stillwind',
    'Stillwind',
    '7706 SW 50th Rd, Gainesville, FL 32608',
    'https://www.zillow.com/homedetails/7706-SW-50th-Rd-Gainesville-FL-32608/42720808_zpid/?view=public',
    NULL,
    1,
    8,
    NULL
  );
