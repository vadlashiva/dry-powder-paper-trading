import { fakeIndianMobile } from "./phoneCheck";

test.each(["9999999999", "6666666666", "9999944444", "9898989898", "9888888881", "9876543210", "6789012345", "9876598765", "7000000000"])("%s is rejected", (n) => {
  expect(fakeIndianMobile(n)).toBe(true);
});

test.each(["9845012345", "9448123456", "8105512346", "7019283746", "9740011223", "6362548791", "9900099876"])("%s is accepted", (n) => {
  expect(fakeIndianMobile(n)).toBe(false);
});
