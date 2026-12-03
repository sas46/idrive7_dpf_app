'use strict';

// DID 44BB has been observed with both encodings on supported DDEs.
function regenerationState(raw) {
    switch (raw) {
    case 0: return 'idle';
    case 1:
    case 6: return 'requested';
    case 2:
    case 4: return 'running';
    default: return null;
    }
}

// Engine ECU (0x12) entries from the kit's sgbd_index.json catalogue.
const variants = {
    '0F1F70': 'D75BX7A0', '0F1F80': 'D75BX7A0',
    '0F1F90': 'D70BX7A0', '0F1FA0': 'D70BX7A0',
    '0F1FE8': 'D83BX7C0', '0F1FF0': 'D83BX7C0', '0F1FF4': 'D83BX7C0', '0F1FF8': 'D83BX7C0',
    '0F2670': 'D83BX7C0', '0F2674': 'D83BX7C0', '0F2678': 'D83BX7C0', '0F267C': 'D83BX7C0',
    '0F2C80': 'D94BX7A0',
};

function ddeIdentity(value) {
    if (!Number.isInteger(value) || value < 0 || value > 0xFFFFFF) return null;
    const index = value.toString(16).toUpperCase().padStart(6, '0');
    return index + ' / ' + (variants[index] || 'Unlisted variant');
}

module.exports = { regenerationState, ddeIdentity };
