use anchor_lang::prelude::*;

#[error_code]
pub enum ErrorCode {
    #[msg("Tip amount must be greater than zero")]
    InvalidTipAmount,
    #[msg("Creator wallet does not match registered creator authority")]
    InvalidCreatorWallet,
}
