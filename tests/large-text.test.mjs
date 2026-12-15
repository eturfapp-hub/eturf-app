// ET-059: text-holding controls must grow with the user's font size, so they
// use minHeight, never a fixed height. Icon boxes, dots and images are exempt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const TEXT_CONTROLS = [
  ['src/components/ui/ScreenHeader.tsx', ['bar']],
  ['src/components/shared/AuthGateModal.tsx', ['btn']],
  ['src/features/owner/components/BookingDetailModal.tsx', ['primaryActionBtn', 'cancelActionBtn', 'receiptActionBtn']],
  ['src/features/owner/components/ManualBookingModal.tsx', ['inputBox', 'paymentToggle', 'submitBtn']],
  ['src/features/owner/screens/BookingHistoryScreen.tsx', ['searchBar']],
  ['src/features/owner/screens/EditGroundScreen.tsx', ['inputRow', 'selectorBtn', 'saveBtn', 'modalSubmitBtn']],
  ['src/features/owner/screens/OwnerReviewsScreen.tsx', ['postReplyBtn']],
  ['src/features/owner/screens/StaffManagementScreen.tsx', ['inputBox']],
  ['src/features/player/screens/HomeScreen.tsx', ['filterBtn']],
];

function styleBlock(src, key) {
  const m = src.match(new RegExp(`^  ${key}: \\{([\\s\\S]*?)^  \\},?`, 'm'));
  return m ? m[1] : null;
}

for (const [file, keys] of TEXT_CONTROLS) {
  test(`${file}: text controls use minHeight`, () => {
    const src = readFileSync(file, 'utf8').replace(/\r/g, '');
    for (const key of keys) {
      const block = styleBlock(src, key);
      assert.ok(block, `${key} style not found in ${file}`);
      assert.ok(!/^\s*height:/m.test(block), `${key} in ${file} has a fixed height`);
      assert.ok(/^\s*minHeight:/m.test(block), `${key} in ${file} should set minHeight`);
    }
  });
}

test('tab bars keep their fixed height, so their labels must not scale', () => {
  for (const f of ['src/navigation/PlayerNavigator.tsx', 'src/navigation/OwnerNavigator.tsx']) {
    assert.match(readFileSync(f, 'utf8'), /tabBarAllowFontScaling:\s*false/, f);
  }
});
