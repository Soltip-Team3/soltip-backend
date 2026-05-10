import * as anchor from "@coral-xyz/anchor";

describe("soltip", () => {
  it("Start Test", async function () {
    if (!process.env.ANCHOR_PROVIDER_URL) {
      this.skip();
    }
    const provider = anchor.AnchorProvider.env();
    anchor.setProvider(provider);
    console.log("Test Running");
  });
});
