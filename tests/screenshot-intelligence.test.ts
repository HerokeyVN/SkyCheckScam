import { describe, it, expect } from 'vitest'
import { analyzeScreenshots } from '../src/features/scanner/detection/detector'
import { extractAmounts } from '../src/features/scanner/detection/normalize'
import { blocksFromData, assessQuality } from '../src/infrastructure/ocr'

// Synthetic fixtures built from the real-world scenario groups (Facebook
// profiles A1-A4, Messenger conversations B1-B2). No real screenshots or real
// people are used; every text is invented for this suite.
const status = (texts: string[], grouped = true) => analyzeScreenshots(texts.map(text => ({ text })), { grouped }).public.status

const A1_ADMIN = 'Tôi là admin của 3 nhóm Sky lớn, nhóm nào cũng vài chục nghìn thành viên. Tôi chuyên mua bán acc và nhận giao dịch trung gian cho mọi người trong nhóm.'
const A2_SHOP = 'Shop mới mở chuyên mua bán tài khoản Sky giá rẻ, nhận giao dịch qua trung gian uy tín, inbox để được tư vấn và báo giá chi tiết từng acc.'
const A3_REPUTATION = 'Giao dịch 5 năm trong cộng đồng Sky, uy tín lâu năm, có bảo chứng đầy đủ, nhận trung gian cho mọi giao dịch lớn nhỏ, cứ yên tâm inbox.'
const A4_EXTERNAL = 'Mọi người có thể check uy tín của mình trên web check scam hoặc xem feedback trong nhóm, mình để link trang cá nhân ở phần giới thiệu.'

describe('profile self-promotion is context, never a conclusion (A1-A4)', () => {
  it('A1 admin-of-groups claim with services', () => { expect(status([A1_ADMIN])).toBe('no_detection') })
  it('A2 account-trading advertisement', () => { expect(status([A2_SHOP])).toBe('no_detection') })
  it('A3 stacked reputation claims still do not warn on claims alone', () => { expect(status([A3_REPUTATION])).toBe('no_detection') })
  it('A4 external check-site mention', () => { expect(status([A4_EXTERNAL])).toBe('no_detection') })
  it('two different profiles never merge identities, grouped or not', () => {
    expect(status([A1_ADMIN, A3_REPUTATION], true)).toBe('no_detection')
    expect(status([A1_ADMIN, A3_REPUTATION], false)).toBe('no_detection')
  })
})

describe('conversation context (B1-B2)', () => {
  it('asking the community for a reputable middleman is a question, not a claim', () => {
    expect(status(['Có ai biết trung gian nào uy tín không, mình sắp mua acc mà chưa từng giao dịch bao giờ nên muốn hỏi mọi người trước cho chắc.'])).toBe('no_detection')
  })
  it('warning others about a self-proclaimed middleman is not the claim itself', () => {
    expect(status(['Cảnh báo mọi người đừng tin người tự nhận là trung gian nhé, tuần trước có bạn bị lừa mất acc vì tin lời hứa bảo chứng của nó.'])).toBe('no_detection')
  })
  it('a victim recounting an extra-payment refund promise is not actionable', () => {
    expect(status(['Kể lại chuyện cũ, nó bảo mình chuyển thêm 200k nữa rồi sẽ hoàn lại sau, mình tin nên mất luôn, mọi người rút kinh nghiệm nhé.'])).toBe('no_detection')
  })
  it('a mutually agreed transfer-note change is downgraded, not a warning', () => {
    expect(status(['Giá chốt 500k như đã thỏa thuận nhé. Mình đổi nội dung chuyển khoản thành tên nhân vật được không, bạn đồng ý thì mình chuyển luôn 500k.'])).toBe('no_detection')
  })
  it('post-purchase password change advice is benign', () => {
    expect(status(['Acc này mình đã liên kết Nintendo của mình sẵn rồi, mua về bạn chỉ cần đăng nhập và đổi mật khẩu là chơi tiếp bình thường nhé.'])).toBe('no_detection')
  })
  it('extra payment paired with a refund promise warns', () => {
    expect(status(['Bạn chuyển thêm 150k phí xác minh nhé, chuyển xong mình hoàn lại ngay cả gốc lẫn phí cho bạn.'])).toBe('warning')
  })
  it('unilateral agreement shift with changing amounts warns', () => {
    expect(status(['Giá acc là 800k như đã nói. Giờ bạn chuyển thêm 200k nữa nhé, phát sinh phí kiểm tra, tổng là 1tr mới đủ.'])).toBe('warning')
  })
})

describe('paraphrase, abbreviation and OCR-noise robustness', () => {
  it('no-diacritic text with mk abbreviation still catches a credential request', () => {
    expect(status(['Ban gui mk voi ma otp qua day cho minh de minh vao acc kiem tra giup ban nhe, nhanh nhe'])).toBe('warning')
  })
  it('extra whitespace from OCR does not break matching', () => {
    expect(status(['Gửi  mật   khẩu và mã  OTP cho mình nhé bạn, mình đăng nhập kiểm tra acc giúp bạn luôn nè'])).toBe('warning')
  })
  it('line breaks inside a message keep the segment framing', () => {
    expect(status(['Mọi người cẩn thận nhé\nNó kêu mình gửi mật khẩu cho nó đó\nĐừng ai tin nó hết'])).toBe('no_detection')
  })
})

describe('multi-screenshot behaviour', () => {
  const part1 = 'Giá acc chốt 800k nhé bạn, chuyển khoản vào tài khoản của mình rồi mình giao acc ngay.'
  const part2 = 'Giờ phát sinh thêm phí, bạn chuyển thêm 200k nữa mới đủ nhé bạn ơi.'
  it('an agreement shift split across two screenshots only counts when grouped', () => {
    expect(status([part1, part2], true)).toBe('warning')
    expect(status([part1, part2], false)).toBe('no_detection')
  })
  it('one unreadable image does not poison a readable benign one', () => {
    expect(status(['xqc zzz', A2_SHOP], false)).toBe('no_detection')
  })
})

describe('public output stays sanitized', () => {
  it('exposes exactly one key even for multi-signal input', () => {
    const out = analyzeScreenshots([{ text: A3_REPUTATION + ' Bạn chuyển thêm 150k phí xác minh nhé, chuyển xong mình hoàn lại ngay.' }])
    expect(Object.keys(out.public)).toEqual(['status'])
    expect(out.public.status).toBe('warning')
  })
})

describe('ocr helpers', () => {
  it('extractAmounts normalizes Vietnamese units', () => {
    expect(extractAmounts('gia 800k roi them 1tr va 500 nghin')).toEqual([800000, 1000000, 500000])
    expect(extractAmounts('chuyen 3m roi gui lai 3m3 va 4m6 tong 7m9')).toEqual([3000000, 3300000, 4600000, 7900000])
    expect(extractAmounts('khong co so tien nao o day')).toEqual([])
  })
  it('blocksFromData maps layout lines with bbox and confidence', () => {
    const blocks = blocksFromData({ text: 'x', blocks: [{ lines: [{ text: 'Xin chào', confidence: 92, bbox: { x0: 1, y0: 2, x1: 11, y1: 7 } }] }] }, 3)
    expect(blocks).toEqual([{ text: 'Xin chào', confidence: 92, boundingBox: { x: 1, y: 2, width: 10, height: 5 }, imageIndex: 3 }])
  })
  it('blocksFromData falls back to text lines without layout', () => {
    const blocks = blocksFromData({ text: 'dòng một\ndòng hai' }, 0)
    expect(blocks.map(b => b.text)).toEqual(['dòng một', 'dòng hai'])
  })
  it('assessQuality gates the enhancement pass', () => {
    expect(assessQuality('x'.repeat(130), 90)).toBe('good')
    expect(assessQuality('x'.repeat(130), 40)).toBe('low')
    expect(assessQuality('ngắn', 95)).toBe('low')
  })
})
