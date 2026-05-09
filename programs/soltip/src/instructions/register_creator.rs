use anchor_lang::prelude::*;
use crate::state::*;

#[derive(Accounts)]
pub struct RegisterCreator<'info> {
    #[account(
        init,
        payer = authority,
        space = CreatorProfile::LEN,
        seeds = [b"creator", authority.key().as_ref()],
        bump,
    )]
    pub creator_profile: Account<'info, CreatorProfile>,

    #[account(mut)]
    pub authority: Signer<'info>,
    pub system_program: Program<'info, System>,
}

pub fn handle_register_creator(ctx: Context<RegisterCreator>, _handle: String) -> Result<()> {
    let profile = &mut ctx.accounts.creator_profile;
    profile.authority            = ctx.accounts.authority.key();
    profile.total_tips_received  = 0;
    profile.tip_count            = 0;
    profile.bump                 = ctx.bumps.creator_profile;
    Ok(())
}