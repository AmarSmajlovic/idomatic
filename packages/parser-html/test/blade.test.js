import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "fs";
import os from "os";
import path from "path";
import parseHTML from "../index.js";

const config = { attributeName: "data-testid", prefix: "", excludeTags: [] };
let dir;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "idomatic-blade-"));
});
afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});
async function run(name, content) {
  const file = path.join(dir, name);
  fs.writeFileSync(file, content);
  const changed = await parseHTML(file, config, false);
  return { out: fs.readFileSync(file, "utf-8"), changed };
}

describe("Blade", () => {
  const src = `{{-- <div>commented out</div> --}}
@php
  $limit = $count > 3 ? "<b>" : "";
@endphp
<form method="POST" action="{{ route('login') }}" @if($count > 0) class="busy" @endif>
  @csrf
  <input name="email" value="{{ old('email') }}">
  <x-button aria-label="Log in" :disabled="$count > 5">Log in</x-button>
  <x-slot:footer><p>Help</p></x-slot:footer>
  @php($items = collect([1, 2])->filter(fn ($i) => $i > 1))
  <?php if ($a < $b): ?><span>Raw PHP</span><?php endif; ?>
</form>
`;

  it("tags the markup and leaves Blade and PHP code alone", async () => {
    const { out } = await run("login.blade.php", src);
    expect(out).toContain(
      `<form method="POST" action="{{ route('login') }}" @if($count > 0) class="busy" @endif data-testid="form">`
    );
    expect(out).toContain(`<input name="email" value="{{ old('email') }}" data-testid="input-email">`);
    expect(out).toContain(
      `<x-button aria-label="Log in" :disabled="$count > 5" data-testid="x-button-log-in">`
    );
    expect(out).toContain('<x-slot:footer><p data-testid="p">Help</p></x-slot:footer>');
    expect(out).toContain('<span data-testid="span">Raw PHP</span>');
    expect(out).toContain("{{-- <div>commented out</div> --}}");
    expect(out).toContain('$limit = $count > 3 ? "<b>" : "";');
    expect(out.match(/data-testid="/g)).toHaveLength(5);
  });

  it("is idempotent", async () => {
    const { out } = await run("a.blade.php", src);
    const second = await run("a.blade.php", out);
    expect(second.changed).toBe(false);
  });
});

describe("Plain PHP templates", () => {
  it("skips <?php ?> and <?= ?> blocks", async () => {
    const { out } = await run(
      "nav.php",
      '<nav aria-label="Main"><?php foreach ($links as $l): ?><a href="<?= $l->url ?>"><?= $l->name ?></a><?php endforeach; ?></nav>'
    );
    expect(out).toBe(
      '<nav aria-label="Main" data-testid="nav-main"><?php foreach ($links as $l): ?><a href="<?= $l->url ?>" data-testid="a"><?= $l->name ?></a><?php endforeach; ?></nav>'
    );
  });
});
