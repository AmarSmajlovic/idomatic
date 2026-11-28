import Link from "next/link";

const links = [
  { label: "Docs", href: "/docs" },
  { label: "Changelog", href: "/changelog" },
  { label: "GitHub", href: "https://github.com/AmarSmajlovic/idomatic" },
  { label: "npm", href: "https://www.npmjs.com/package/@idomatic/core" },
  { label: "Buy me a coffee", href: "https://www.buymeacoffee.com/AmarSmajlovic" },
];

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <p>
          <span className="site-footer-mark">#idomatic</span> is open source
          under the MIT license, made by Amar Smajlovic.
        </p>
        <ul>
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href}>{l.label}</Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
