function convertSnakeToCamel(str: string) {
    const arr = str.toLowerCase().split("_")
    if (arr[0] == null)
        return ""
    return arr[0] + arr.slice(1).map(s => s[0]?.toUpperCase() + s.slice(1)).join("")
}

export default function toSnakeCase<T extends Record<string, any>>(objInput: Record<string, any>) {
    const returnVal: Record<string, any> = {}
    for (const [key, value] of Object.entries(objInput)) {
        returnVal[convertSnakeToCamel(key)] = value 
    }
    return returnVal as T
}