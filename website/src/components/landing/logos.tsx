import {
  siAngular, siAstro, siDjango, siEmberdotjs, siHandlebarsdotjs, siHtml5,
  siLaravel, siLit, siMdx, siPhp, siPug, siReact, siRubyonrails, siBlazor,
  siSolid, siSvelte, siSwift, siSymfony, siVuedotjs, siFlutter, siJetpackcompose,
} from "simple-icons";

type Icon = { title: string; path: string; hex: string };

// Twig has no logo of its own in Simple Icons; it is Symfony's template engine.
export const logos: Record<string, Icon> = {
  react: siReact,
  "react-native": siReact,
  swiftui: siSwift,
  flutter: siFlutter,
  compose: siJetpackcompose,
  solid: siSolid,
  vue: siVuedotjs,
  svelte: siSvelte,
  astro: siAstro,
  angular: siAngular,
  lit: siLit,
  ember: siEmberdotjs,
  blade: siLaravel,
  twig: siSymfony,
  jinja: siDjango,
  erb: siRubyonrails,
  razor: siBlazor,
  handlebars: siHandlebarsdotjs,
  pug: siPug,
  php: siPhp,
  mdx: siMdx,
  html: siHtml5,
};

/** Relative luminance of a hex colour, 0 (black) to 1 (white). */
function luminance(hex: string) {
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Brand colour for a key, plus whether it is too dark to show on a dark page. */
export function brand(key: string) {
  const icon = logos[key];
  return { color: `#${icon.hex}`, dark: luminance(icon.hex) < 0.09 };
}

export function Logo({ name, size = 24 }: { name: string; size?: number }) {
  const icon = logos[name];
  const { color, dark } = brand(name);
  return (
    <svg
      className="lp-logo"
      data-dark={dark ? "" : undefined}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      style={{ "--brand": color } as React.CSSProperties}
    >
      <path d={icon.path} />
    </svg>
  );
}
