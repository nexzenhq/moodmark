import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export const getPlaceholder = (width: number, height: number) =>
    `https://v0.dev/placeholder.svg?height=${height}&width=${width}`
// returns a promise that resolves after a given number of milliseconds
export function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

export function removeDuplicates(arr1: string[], arr2: string[]): string[] {
    const combined = [...arr1, ...arr2];
    return [...new Set(combined)];
}
// qr code img generator, default size is 250x250px
export function getQrCode(link: string, size?: string): string {
    const qrValue = link;
    const qrSize = size || "250";
    return `https://api.qrserver.com/v1/create-qr-code/?size=${qrSize}x${qrSize}&data=${qrValue}`;
}

// check if email is valid and returns true or false
export function isEmailValid(email: string): boolean {
    const regex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return regex.test(email);
}

export function nullChecker(string: any, optinalPassedString?: string) {
    if (
        string === undefined ||
        string === null ||
        string === "" ||
        string === " " ||
        string === false
    ) {
        if (
            optinalPassedString === undefined ||
            optinalPassedString == null ||
            optinalPassedString == ""
        ) {
            return null;
        } else return optinalPassedString;
    } else return string;
}

// contaverts text to normal case
export function convertToNormalCase(inputString: string | undefined) {
    if (!inputString) return inputString;
    const splittedString = inputString.split(".").pop();
    const string = splittedString || inputString;
    const words = string.replace(/([a-z])([A-Z])/g, "$1 $2").split(/_|\s+/);
    const capitalizedWords = words.map(
        (word) => word.charAt(0).toUpperCase() + word.slice(1),
    );
    return capitalizedWords.join(" ");
}

// capitalize the first letter of a string
export function capitalizeFirstLetter(
    string: string | undefined,
): string | undefined {
    if (!string) return string;
    return string.charAt(0).toUpperCase() + string.slice(1);
}

// Generate a random number in a range.
export const randomNum = (min: number, max: number): number =>
    Math.floor(Math.random() * (max - min)) + min;

// string shortner
export function truncateString(
    str: string | undefined,
    maxStrLength: number,
): string {
    if (!str) return "";
    if (str.length > maxStrLength) return `${str.slice(0, maxStrLength)}...`;
    return str;
}

// uniq code generator that takes in current time
export const generateUniqueCode = (): string | null => {
    const currentTime = new Date();
    const uniqueCode =
        Math.random().toString(36).substring(2, 14) +
        currentTime
            .toISOString()
            .replace(/[-:.TZ]/g, Math.random().toString(32).substring(2, 3)) +
        Math.random().toString(36).substring(2, 14) +
        Math.random().toString(32).substring(2, 8) +
        Math.random().toString(36).substring(2, 14);
    return uniqueCode?.toString();
};

