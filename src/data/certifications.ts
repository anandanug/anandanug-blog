export interface Certification {
  name: string
  url: string
  /** Badge image (hotlinked from the issuer). Omit when the issuer only gives a certificate. */
  badge?: string
}

export interface CertificationGroup {
  issuer: string
  items: Certification[]
}

const credly = (id: string, file: string) =>
  `https://images.credly.com/size/340x340/images/${id}/${file}`

export const certifications: CertificationGroup[] = [
  {
    issuer: 'Anthropic',
    items: [
      {
        name: 'Claude Certified Architect – Professional',
        url: 'https://www.credly.com/badges/c7e3bc4d-7ba4-40ce-9b01-9826c423214f',
        badge: credly('7583afbc-4aab-4c7d-8af4-d9af72786ab3', 'blob')
      },
      {
        name: 'Claude Certified Developer – Professional',
        url: 'https://www.credly.com/badges/83c1c0ac-b3c2-47a6-87b4-17335e3a7087',
        badge: credly('85a28eb6-654c-4b2a-8940-e4b2ce807ff8', 'blob')
      }
    ]
  },
  {
    issuer: 'Databricks',
    items: [
      {
        name: 'Databricks Certified Machine Learning Professional',
        url: 'https://credentials.databricks.com/387adbed-0ec1-4ae6-a3f6-f4c0b96a2871',
        badge: 'https://templates.images.credential.net/17613135893578012782177778849181.png'
      },
      {
        name: 'Databricks Certified Generative AI Engineer Associate',
        url: 'https://credentials.databricks.com/35136e0a-0512-45f4-a556-0c7057c26a80',
        badge: 'https://templates.images.credential.net/17613129875092573230567689119660.png'
      }
    ]
  },
  {
    issuer: 'Amazon Web Services',
    items: [
      {
        name: 'AWS Certified Machine Learning Engineer – Associate',
        url: 'https://www.credly.com/badges/d47e6a80-5d86-475c-873e-66e813224839',
        badge: credly('1a634b4e-3d6b-4a74-b118-c0dcb429e8d2', 'image.png')
      }
    ]
  },
  {
    issuer: 'Neo4j',
    items: [
      {
        name: 'Neo4j Certified Professional',
        url: 'https://graphacademy.neo4j.com/c/0f05bb94-2af9-49e0-bfa1-4a7d9c96e576'
      }
    ]
  },
  {
    issuer: 'Snowflake',
    items: [
      {
        name: 'SnowPro® Core Certification',
        url: 'https://achieve.snowflake.com/17f99ec9-e6f2-47f2-b451-1d05ec00f702',
        badge: 'https://templates.images.credential.net/17217634052294912642396856123542.png'
      },
      {
        name: 'Snowflake Technical Sales Professional Accreditation',
        url: 'https://spnbadges.snowflake.com/1939a3b8-22f1-4026-ac12-4c85a528363f',
        badge: 'https://templates.images.credential.net/16971319519430558458852601810426.png'
      },
      {
        name: 'Snowflake Sales Professional Accreditation',
        url: 'https://spnbadges.snowflake.com/2ab53465-cb69-4db5-8a2f-6fb572666380',
        badge: 'https://templates.images.credential.net/16971317546416813324468693876963.png'
      }
    ]
  },
  {
    issuer: 'Dataiku',
    items: [
      {
        name: 'Dataiku Generative AI Practitioner',
        url: 'https://verify.skilljar.com/c/gc9tdgowhe7j'
      },
      { name: 'Dataiku Expert AI Consultant', url: 'https://verify.skilljar.com/c/r7a3a9ffx2w8' },
      { name: 'Dataiku Advanced AI Consultant', url: 'https://verify.skilljar.com/c/4pk58o5rcsq6' },
      {
        name: 'Dataiku Associate AI Consultant',
        url: 'https://verify.skilljar.com/c/v7ayc63a9h3j'
      },
      { name: 'Dataiku MLOps Practitioner', url: 'https://verify.skilljar.com/c/pzscv7seetan' },
      { name: 'Dataiku Developer', url: 'https://verify.skilljar.com/c/7wo7gqsk9p6h' },
      { name: 'Dataiku Advanced Designer', url: 'https://verify.skilljar.com/c/yuw39mxiyu7y' },
      { name: 'Dataiku ML Practitioner', url: 'https://verify.skilljar.com/c/tinztkrema6u' },
      { name: 'Dataiku Core Designer', url: 'https://verify.skilljar.com/c/v4tje2sd6onc' }
    ]
  }
]
