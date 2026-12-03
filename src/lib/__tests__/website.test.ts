import { websiteLabel, websiteUrl } from "../website";

describe("roaster website", () => {
  it("opens a bare domain over https and keeps a typed scheme", () => {
    expect(websiteUrl(" seycoffee.com ")).toBe("https://seycoffee.com");
    expect(websiteUrl("http://sey.com/shop")).toBe("http://sey.com/shop");
    expect(websiteUrl("HTTPS://Sey.com")).toBe("HTTPS://Sey.com");
  });

  it("shows the address without scheme, www or trailing slash", () => {
    expect(websiteLabel("https://www.seycoffee.com/")).toBe("seycoffee.com");
    expect(websiteLabel("www.sey.com/shop")).toBe("sey.com/shop");
    expect(websiteLabel("seycoffee.com")).toBe("seycoffee.com");
  });
});
