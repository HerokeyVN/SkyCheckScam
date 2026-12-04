import { describe, it, expect } from 'vitest'
import { analyzeScreenshots } from '../src/features/scanner/detection/detector'
import { foldText } from '../src/features/scanner/detection/normalize'

const status = (texts: string[], grouped = true) => analyzeScreenshots(texts.map(text => ({ text })), { grouped }).public.status

describe('normalization', () => {
  it('strips Vietnamese diacritics', () => {
    expect(foldText('Mật khẩu Liên kết Đừng')).toBe('mat khau lien ket dung')
  })
})

describe('strong patterns warn', () => {
  it('credential request', () => {
    expect(status(['Bạn gửi mật khẩu với mã OTP qua đây cho mình để mình đăng nhập hộ nhé'])).toBe('warning')
  })
  it('account linking of their provider into your account', () => {
    expect(status(['Cho mình liên kết Nintendo của mình vào acc bạn, xong mình trả acc ngay'])).toBe('warning')
  })
  it('payment description concealment', () => {
    expect(status(['Chuyển khoản nhớ đừng ghi nội dung gì nhé, ghi là quà tặng thôi'])).toBe('warning')
  })
  it('account handover request', () => {
    expect(status(['Đưa acc cho mình đăng nhập là xong, tin mình đi bạn ơi'])).toBe('warning')
  })
})

describe('context guards prevent false accusations', () => {
  it('warning about self-proclaimed admins (spec example B/C)', () => {
    expect(status(['Nó tự nhận là admin nhóm này, cẩn thận nhé mọi người'])).toBe('no_detection')
    expect(status(['Đừng tin người tự nhận là admin'])).not.toBe('warning')
  })
  it('victim recounting a credential request', () => {
    expect(status(['Hôm qua mình bị lừa, nó kêu mình gửi mật khẩu với mã OTP cho nó rồi chiếm acc luôn'])).toBe('no_detection')
  })
  it('safety advice not to share credentials', () => {
    expect(status(['Mọi người đừng gửi mật khẩu hay mã OTP cho bất kỳ ai nhé, kể cả người tự xưng là admin'])).not.toBe('warning')
  })
  it('legitimate admin biography alone is only a weak signal', () => {
    expect(status(['Tôi là admin của nhóm Sky Việt Nam, nhóm hiện có rất nhiều thành viên tham gia mỗi ngày'])).toBe('no_detection')
  })
  it('normal account-linking help question', () => {
    expect(status(['Làm sao để liên kết tài khoản Nintendo vào Sky vậy mọi người, mình mới chơi nên chưa biết'])).toBe('no_detection')
  })
  it('ordinary payment instruction with a clear description', () => {
    expect(status(['Bạn chuyển khoản vào số này, ghi nội dung là mua pass tháng 12 giúp mình nhé'])).toBe('no_detection')
  })
  it('ordinary heart trade without risky terms', () => {
    expect(status(['Mình bán 300 tim, bạn nào cần thì nhắn mình thương lượng giá nhé, cảm ơn mọi người'])).toBe('no_detection')
  })
  it('ordinary IAP interest', () => {
    expect(status(['Có ai bán season pass không, mình muốn mua một cái tặng bạn mình cuối tuần này'])).toBe('no_detection')
  })
})

describe('aggregation is conservative', () => {
  it('two distinct weak categories combine into a warning', () => {
    expect(status(['Mua pass thì chuyển trước hết cho mình nhé, nhanh lên không thì người khác lấy mất đó'])).toBe('warning')
  })
  it('duplicate screenshots do not multiply evidence', () => {
    const text = 'Tôi là admin của nhóm Sky Việt Nam, nhóm hiện có rất nhiều thành viên tham gia mỗi ngày'
    const once = analyzeScreenshots([{ text }])
    const twice = analyzeScreenshots([{ text }, { text }])
    expect(twice.internal.length).toBe(once.internal.length)
    expect(twice.public.status).toBe('no_detection')
  })
  it('weak signals do not combine across unrelated screenshots', () => {
    const a = 'Mua pass thì chuyển trước hết cho mình nhé bạn ơi, cảm ơn bạn nhiều'
    const b = 'Nhanh lên không thì người khác lấy mất đó, chốt nhanh giúp mình nhé'
    expect(status([a, b], true)).toBe('warning')
    expect(status([a, b], false)).toBe('no_detection')
  })
  it('unreadable text is insufficient data, never safe', () => {
    expect(status(['asdf qwer'])).toBe('insufficient_data')
    expect(status([''])).toBe('insufficient_data')
  })
  it('public result exposes only the status', () => {
    const out = analyzeScreenshots([{ text: 'Bạn gửi mật khẩu với mã OTP qua đây cho mình để mình đăng nhập hộ nhé' }])
    expect(Object.keys(out.public)).toEqual(['status'])
  })
})
