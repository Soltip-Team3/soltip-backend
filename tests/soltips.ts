import * as anchor from "@coral-xyz/anchor";

describe("soltip", () => {
    const provider = anchor.AnchorProvider.env();
    anchor.setProvider(provider);
    it("Start Test", async () => {
        console.log("Test Running");
    });
});