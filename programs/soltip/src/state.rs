use anchor_lang::prelude::*;

/// PDA seeds: [b"creator", authority.key()]
/// Stores aggregate stats for a registered creator.
#[account]
pub struct CreatorProfile {
    pub authority: Pubkey,        // 32  — creator's wallet
    pub total_tips_received: u64, // 8   — in USDC micro-units (6 decimals)
    pub tip_count: u64,           // 8
    pub bump: u8,                 // 1
}

impl CreatorProfile {
    pub const LEN: usize = 8 + 32 + 8 + 8 + 1; // discriminator + fields
}

/// PDA seeds: [b"supporter", creator_profile.key(), tipper.key()]
/// Tracks cumulative tips from one supporter to one creator.
#[account]
pub struct SupporterStats {
    pub creator: Pubkey,  // 32
    pub tipper: Pubkey,   // 32
    pub total_tipped: u64, // 8  — micro-USDC
    pub tip_count: u64,   // 8
    pub badge_level: u8,  // 1  — 1-5 based on cumulative amount
    pub bump: u8,         // 1
}

impl SupporterStats {
    pub const LEN: usize = 8 + 32 + 32 + 8 + 8 + 1 + 1;

    /// Badge levels based on cumulative USDC tipped (whole dollars).
    pub fn compute_badge_level(total_micro: u64) -> u8 {
        let dollars = total_micro / 1_000_000;
        match dollars {
            d if d >= 100 => 5,
            d if d >= 50  => 4,
            d if d >= 20  => 3,
            d if d >= 10  => 2,
            _             => 1,
        }
    }
}