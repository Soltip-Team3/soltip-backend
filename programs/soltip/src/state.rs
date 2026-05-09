use anchor_lang::prelude::*;

/// PDA seeds: [b"creator", authority.key()]
/// Stores aggregate stats for a registered creator (USDC tips only in `total_tips_received`).
#[account]
pub struct CreatorProfile {
    pub authority: Pubkey,        // 32  — creator's wallet
    pub total_tips_received: u64, // 8   — cumulative micro-USDC (`send_tip` only)
    pub tip_count: u64,           // 8   — USDC tip count (`send_tip` only)
    pub bump: u8,                 // 1
}

impl CreatorProfile {
    pub const LEN: usize = 8 + 32 + 8 + 8 + 1; // discriminator + fields
}

/// PDA seeds: `[b"creator_sol", creator_profile.key()]`
/// Cumulative native SOL tips for one creator profile (separate from USDC totals).
#[account]
pub struct CreatorSolTotals {
    pub creator_profile: Pubkey, // 32
    pub total_lamports: u64,     // 8
    pub tip_count: u64,          // 8
    pub bump: u8,                // 1
}

impl CreatorSolTotals {
    pub const LEN: usize = 8 + 32 + 8 + 8 + 1;
}

/// PDA seeds: USDC tips `[b"supporter", ...]`; SOL tips `[b"supporter_sol", ...]`.
/// Tracks cumulative tips from one supporter to one creator (units match the instruction).
#[account]
pub struct SupporterStats {
    pub creator: Pubkey,  // 32
    pub tipper: Pubkey,   // 32
    pub total_tipped: u64, // 8  — USDC path: micro-USDC; SOL path: lamports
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

    /// Badge levels based on cumulative SOL tipped (whole SOL).
    pub fn compute_badge_level_lamports(total_lamports: u64) -> u8 {
        let sol = total_lamports / 1_000_000_000;
        match sol {
            s if s >= 100 => 5,
            s if s >= 50  => 4,
            s if s >= 20  => 3,
            s if s >= 10  => 2,
            _             => 1,
        }
    }
}