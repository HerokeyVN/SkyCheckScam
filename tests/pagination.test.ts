import { describe, it, expect } from 'vitest'
import { pageItems } from '../src/domain/pagination'
describe('numbered pagination window', () => {
  it('page 1 of 21', () => { expect(pageItems(1, 21)).toEqual([1, 2, 3, 'ellipsis', 20, 21]) })
  it('page 10 of 21', () => { expect(pageItems(10, 21)).toEqual([1, 'ellipsis', 9, 10, 11, 'ellipsis', 21]) })
  it('page 21 of 21', () => { expect(pageItems(21, 21)).toEqual([1, 2, 'ellipsis', 19, 20, 21]) })
  it('small totals render fully', () => { expect(pageItems(2, 5)).toEqual([1, 2, 3, 4, 5]); expect(pageItems(1, 1)).toEqual([1]) })
  it('empty result set renders nothing', () => { expect(pageItems(1, 0)).toEqual([]) })
  it('clamps an out-of-range current page', () => { expect(pageItems(99, 21)).toEqual(pageItems(21, 21)) })
  it('compact mobile window keeps only first, current, last', () => { expect(pageItems(10, 21, true)).toEqual([1, 'ellipsis', 10, 'ellipsis', 21]) })
  it('never renders every page for large totals', () => { expect(pageItems(50, 100).length).toBeLessThanOrEqual(7) })
})
