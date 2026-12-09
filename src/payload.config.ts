import { s3Storage } from '@payloadcms/storage-s3'
import { mongooseAdapter } from '@payloadcms/db-mongodb'

import sharp from 'sharp' // sharp-import
import path from 'path'
import { buildConfig, PayloadRequest } from 'payload'
import { fileURLToPath } from 'url'

import { Categories } from './collections/Categories'
import { BrandAssets } from './collections/BrandAssets'
import { ExternalDocuments } from './collections/ExternalDocuments'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Posts } from './collections/Posts'
import { Users } from './collections/Users'
import { TrainingSurveys } from './collections/TrainingSurveys'
import { UATSubmissions } from './collections/UATSubmissions'
import { Footer } from './Footer/config'
import { Header } from './Header/config'
import { plugins } from './plugins'
import { defaultLexical } from '@/fields/defaultLexical'
import { getServerSideURL } from './utilities/getURL'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  // Explicitly disable localization to prevent fallback-locale errors
  localization: false,
  admin: {
    meta: {
      title: 'ThreadConnect Admin',
      description: 'ThreadConnect Admin Panel',
      icons: [
        {
          rel: 'icon',
          type: 'image/x-icon',
          url: '/favicon.ico'
        },
        {
          rel: 'icon',
          type: 'image/svg+xml',
          url: '/favicon.svg'
        }
      ],
      titleSuffix: ' - ThreadConnect'
    },
    components: {
      // The `BeforeLogin` component renders a message that you see while logging into your admin panel.
      // Feel free to delete this at any time. Simply remove the line below and the import `BeforeLogin` statement on line 15.
      beforeLogin: ['@/components/BeforeLogin'],
      // The `BeforeDashboard` component renders the 'welcome' block that you see after logging into your admin panel.
      // Feel free to delete this at any time. Simply remove the line below and the import `BeforeDashboard` statement on line 15.
      beforeDashboard: ['@/components/BeforeDashboard'],
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
    user: Users.slug,
    livePreview: {
      breakpoints: [
        {
          label: 'Mobile',
          name: 'mobile',
          width: 375,
          height: 667,
        },
        {
          label: 'Tablet',
          name: 'tablet',
          width: 768,
          height: 1024,
        },
        {
          label: 'Desktop',
          name: 'desktop',
          width: 1440,
          height: 900,
        },
      ],
    },
  },
  // This config helps us configure global or default features that the other editors can inherit
  editor: defaultLexical,
  db: mongooseAdapter({
    url: process.env.DATABASE_URI || '',
  }),
  collections: [Pages, Posts, Media, Categories, Users, ExternalDocuments, BrandAssets, TrainingSurveys, UATSubmissions],
  // Both the new and the old domain, so admin sign-in works on either during the move.
  cors: [getServerSideURL(), 'https://www.threadconnect.net', 'https://threadconnect.net', 'https://connie.one'].filter(Boolean),
  csrf: [getServerSideURL(), 'https://www.threadconnect.net', 'https://threadconnect.net', 'https://connie.one'].filter(Boolean),
  globals: [Header, Footer],
  plugins: [
    ...plugins,
    s3Storage({
      collections: {
        media: {
          disableLocalStorage: true,
          generateFileURL: ({ filename }) => {
            return `https://${process.env.S3_BUCKET_UPLOADS || 'admin-connie-one-uploads'}.s3.${process.env.S3_REGION || 'us-east-1'}.amazonaws.com/${filename}`
          },
        },
        'brand-assets': {
          disableLocalStorage: true,
          generateFileURL: ({ filename }) => {
            return `https://${process.env.S3_BUCKET_UPLOADS || 'admin-connie-one-uploads'}.s3.${process.env.S3_REGION || 'us-east-1'}.amazonaws.com/brand/${filename}`
          },
          prefix: 'brand/',
        },
      },
      bucket: process.env.S3_BUCKET_UPLOADS || 'admin-connie-one-uploads',
      config: {
        credentials: {
          accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
        },
        region: process.env.S3_REGION || 'us-east-1',
      },
    }),
  ],
  secret: process.env.PAYLOAD_SECRET,
  sharp,
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  jobs: {
    access: {
      run: ({ req }: { req: PayloadRequest }): boolean => {
        // Allow logged in users to execute this endpoint (default)
        if (req.user) return true

        // If there is no logged in user, then check
        // for the Vercel Cron secret to be present as an
        // Authorization header:
        const authHeader = req.headers.get('authorization')
        return authHeader === `Bearer ${process.env.CRON_SECRET}`
      },
    },
    tasks: [],
  },
})
