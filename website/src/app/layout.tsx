import type { Metadata } from "next";
import { Layout, Navbar } from "nextra-theme-docs";
import { Banner, Head } from "nextra/components";
import { getPageMap } from "nextra/page-map";
import type { FC, ReactNode } from "react";
import "./globals.css";
import Footer from "@/components/layout/Footer";
import { Analytics } from "@vercel/analytics/next";

export const metadata: Metadata = {
  description:
    "A CLI that writes stable, readable id attributes into React, Vue, Angular, Svelte, Astro, Lit, Blade, Twig, Django, Rails, Razor, Pug, MDX and HTML, named from the labels already in your markup.",
  metadataBase: new URL("https://idomatic.dev"),
  keywords: [
    "idomatic",
    "CLI",
    "HTML",
    "JSX",
    "TSX",
    "React",
    "Vue",
    "Angular",
    "Svelte",
    "Astro",
    "SolidJS",
    "Handlebars",
    "Blade",
    "Twig",
    "Django",
    "Jinja",
    "ERB",
    "Razor",
    "Blazor",
    "Pug",
    "MDX",
    "Lit",
    "React Native",
    "ID Injection",
    "Testing",
    "QA",
    "Automation",
  ],
  generator: "idomatic CLI",
  applicationName: "idomatic",
  appleWebApp: {
    title: "idomatic",
  },
  title: {
    default: "idomatic – Automatic ID Injection CLI",
    template: "%s | idomatic",
  },
  openGraph: {
    url: "./",
    siteName: "idomatic",
    locale: "en_US",
    type: "website",
  },
  other: {
    "msapplication-TileColor": "#fff",
  },
  twitter: {
    site: "https://idomatic.dev",
  },
  alternates: {
    canonical: "./",
  },
};

const banner = (
  <Banner dismissible={false}>
    idomatic 1.5 adds Blade, Twig, Django, Rails, Razor, Pug, MDX, Lit and more.{" "}
    <a href="/changelog" style={{ textDecoration: "underline" }}>
      See what changed
    </a>
  </Banner>
);
const navbar = (
  <Navbar
    className="max-w-7xl!"
    logoLink="/"
    logo={
      <p className="text-xl font-semibold tracking-tight no-underline">
        <span style={{ color: "#c8102e" }}>#</span>idomatic
      </p>
    }
    projectLink="https://github.com/AmarSmajlovic/idomatic"
  />
);

const RootLayout: FC<{
  children: ReactNode;
}> = async ({ children }) => {
  const pageMap = await getPageMap();
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <Head />
      <body>
        <Layout
          banner={banner}
          navbar={navbar}
          pageMap={pageMap}
          docsRepositoryBase="https://github.com/AmarSmajlovic/idomatic/blob/main/website"
          editLink="Edit this page on GitHub"
          sidebar={{ defaultMenuCollapseLevel: 1 }}
          footer={<Footer />}
        >
          {children}
        </Layout>
        {/* Analytics */}
        <Analytics />
      </body>
    </html>
  );
};

export default RootLayout;
