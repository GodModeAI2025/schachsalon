//! Offline adapter. Only the authoritative, locally constructed position is checked.
use chasolver::{is_unwinnable_fast, winnability, Winnability};
use chess::{Board, Color};
use std::str::FromStr;

const LIMIT: usize = 128;
static mut INPUT: [u8; LIMIT] = [0; LIMIT];

#[no_mangle]
pub extern "C" fn fen_buffer() -> *mut u8 {
    std::ptr::addr_of_mut!(INPUT).cast()
}

// 0 = unresolved, 1 = a legal helpmate exists, 2 = mating is impossible.
// The fast test proves dead positions only. It never grants a win.
#[no_mangle]
pub extern "C" fn possible(length: usize, side: u32, full: u32) -> u32 {
    if length > LIMIT || side > 1 {
        return 0;
    }
    // Single-threaded WebAssembly. The caller fills the static, bounded buffer
    // before each invocation. Nothing borrows it across calls.
    let bytes = unsafe { std::slice::from_raw_parts(fen_buffer(), length) };
    let Ok(fen) = std::str::from_utf8(bytes) else {
        return 0;
    };
    let Ok(board) = Board::from_str(fen) else {
        return 0;
    };
    let color = if side == 0 { Color::White } else { Color::Black };
    if is_unwinnable_fast(&board, color) {
        return 2;
    }
    if full == 0 {
        return 0;
    }
    match winnability(&board, color) {
        Some(Winnability::Unwinnable) => 2,
        Some(Winnability::Winnable { .. }) => 1,
        None => 0,
    }
}
