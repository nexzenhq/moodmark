import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

// export async function base64ToImageData(base64: string): Promise<ImageData> {
//     const img = document.createElement("img")
//     img.src = base64
//     await img.decode()
//     const canvas = document.createElement("canvas")
//     canvas.width = img.width
//     canvas.height = img.height
//     const ctx = canvas.getContext("2d")!
//     ctx.drawImage(img, 0, 0)
//     return ctx.getImageData(0, 0, img.width, img.height)
// }