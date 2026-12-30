/** Gộp các ảnh, video đứng liền nhau thành một hàng để đỡ tốn chiều cao */
export function groupVisual<T extends { type: string }>(blocks: T[]): T[][] {
  const visual = (b?: T) => b?.type === 'image' || b?.type === 'video'
  return blocks.reduce<T[][]>((rows, block) => {
    const last = rows.at(-1)
    if (visual(block) && visual(last?.[0])) last!.push(block)
    else rows.push([block])
    return rows
  }, [])
}
