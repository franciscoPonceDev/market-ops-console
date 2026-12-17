This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Lighthouse

**On production, desktop scores 100 in all four. Mobile scores 100 in three, and its performance varied between 81 and 89 over four local runs (17 December 2026).**

The table is from the Vercel preview of `5fce79f`, one run each, 17 December 2026.

|                | Mobile | Desktop |
| -------------- | -----: | ------: |
| Performance    |     91 |     100 |
| Accessibility  |    100 |     100 |
| Best practices |     92 |      92 |
| SEO            |     60 |      60 |

- **SEO:** the only failed check is `noindex`, which Vercel adds to every preview so it stays out of search. Production doesn't send it.
- **Best practices:** the only error is Vercel's preview toolbar, which the content security policy blocks on purpose.
- **Performance:** Next renders the page on request for Lighthouse instead of serving the prerendered one, so real visits may be faster.
