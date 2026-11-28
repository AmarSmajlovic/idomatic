import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "fs";
import os from "os";
import path from "path";
import parseHTML from "../index.js";

const config = { attributeName: "data-testid", prefix: "", excludeTags: [] };
let dir;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "idomatic-razor-"));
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

describe("Razor (.cshtml)", () => {
  const src = `@model List<Product>
@using System.Collections.Generic
@* <div>removed</div> *@
@{
    ViewData["Title"] = "Products";
    var featured = Model.Where(p => p.Price > 10).ToList<Product>();
}
<ul class="products">
    @foreach (var p in Model.OfType<Product>())
    {
        <li title="@p.Name">@p.Name</li>
    }
</ul>
<partial name="_Footer" />
@if (Model.Count > 0)
{
    <text>Total: @(Model.Count > 1 ? "many" : "one")</text>
}
<button type="submit" asp-action="Save">Save</button>
`;

  it("tags markup and leaves C# alone", async () => {
    const { out } = await run("Index.cshtml", src);
    expect(out).toContain("@model List<Product>\n");
    expect(out).toContain(".ToList<Product>();");
    expect(out).toContain("Model.OfType<Product>())");
    expect(out).toContain('<ul class="products" data-testid="ul">');
    expect(out).toContain('<li title="@p.Name" data-testid="li">');
    expect(out).toContain('<partial name="_Footer" />');
    expect(out).toContain("<text>Total:");
    expect(out).toContain('<button type="submit" asp-action="Save" data-testid="button-submit">');
    expect(out.match(/data-testid="/g)).toHaveLength(3);
    expect((await run("Index.cshtml", out)).changed).toBe(false);
  });
});

describe("Blazor (.razor)", () => {
  const src = `@page "/counter"
@inject ILogger<Counter> Logger

<h1>Counter</h1>
<p role="status">Current count: @currentCount</p>
<button class="btn" @onclick="() => currentCount++">Click me</button>
<EditForm Model="@model" OnValidSubmit="Save">
  <InputText @bind-Value="model.Name" placeholder="Name" />
  <ProductCard Product="@featured" />
</EditForm>

@code {
    private int currentCount = 0;
    private List<string> names = new();
    void Save() { if (currentCount > 1) { } }
}
`;

  it("tags elements and pass-through built-ins, not custom components", async () => {
    const { out } = await run("Counter.razor", src);
    expect(out).toContain("@inject ILogger<Counter> Logger");
    expect(out).toContain('<h1 data-testid="h1">Counter</h1>');
    expect(out).toContain('<p role="status" data-testid="p-status">');
    expect(out).toContain('<button class="btn" @onclick="() => currentCount++" data-testid="button">');
    expect(out).toContain('<EditForm Model="@model" OnValidSubmit="Save" data-testid="editform">');
    expect(out).toContain('<InputText @bind-Value="model.Name" placeholder="Name" data-testid="inputtext-name" />');
    expect(out).toContain('<ProductCard Product="@featured" />');
    expect(out).toContain("private List<string> names = new();");
    expect(out.match(/data-testid="/g)).toHaveLength(5);
  });
});
