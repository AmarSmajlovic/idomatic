import { describe, it, expect } from "vitest";
import fs from "fs";
import os from "os";
import path from "path";
import parseJS from "../index.js";

describe("React Native", () => {
  it("writes testID, named from accessibilityLabel and text", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "idomatic-rn-"));
    const file = path.join(dir, "Login.tsx");
    fs.writeFileSync(
      file,
      `import { Fragment } from "react";
export function Login() {
  return (
    <Fragment>
      <View>
        <TextInput placeholder="Email" />
        <Pressable accessibilityLabel="Log in" onPress={submit}>
          <Text>Log in</Text>
        </Pressable>
      </View>
      <React.Fragment key="x"><Text>Footer</Text></React.Fragment>
    </Fragment>
  );
}
`
    );
    parseJS(file, { attributeName: "testID", prefix: "", excludeTags: [] }, false);
    const out = fs.readFileSync(file, "utf-8");
    expect(out).toContain("<Fragment>");
    expect(out).toContain('<React.Fragment key="x">');
    expect(out).toContain('<View testID="view">');
    expect(out).toContain('<TextInput placeholder="Email" testID="textinput-email" />');
    expect(out).toContain('accessibilityLabel="Log in" onPress={submit} testID="pressable-log-in">');
    expect(out).toContain('<Text testID="text-log-in">Log in</Text>');
    expect(out).toContain('<Text testID="text-footer">Footer</Text>');
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
