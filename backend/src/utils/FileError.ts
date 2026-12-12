export default class FileError extends Error {
    status: number
    constructor(msg: string, status=400) {
        super(msg)
        this.name = "FileError"
        this.status = status
    }

    get payload() {
        return {
            fileError: this.message
        }
    }
}