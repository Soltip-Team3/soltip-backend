pub mod constants;
pub mod error;
pub mod instructions;
pub mod state;

use anchor_lang::prelude::*;

pub use constants::*;
pub use instructions::*;
pub use state::*;

declare_id!("HGT4DoDJ1crx3HM28t1CJBT2KAAzK44y3esrNWCtP1JE");

#[program]
pub mod soltip {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        initialize::handle_initialize(ctx)
    }

    pub fn register_creator(ctx: Context<RegisterCreator>, handle: String) -> Result<()> {
        register_creator::handle_register_creator(ctx, handle)
    }

    /// Send a USDC tip from tipper to creator.
    /// amount_usdc_micro: amount in micro-USDC (1 USDC = 1_000_000).
    pub fn send_tip(ctx: Context<SendTip>, amount_usdc_micro: u64) -> Result<()> {
        send_tip::handle_send_tip(ctx, amount_usdc_micro)
    }

    /// Send a native SOL tip from tipper to creator wallet (lamports).
    pub fn send_tip_sol(ctx: Context<SendTipSol>, amount_lamports: u64) -> Result<()> {
        send_tip_sol::handle_send_tip_sol(ctx, amount_lamports)
    }
}
