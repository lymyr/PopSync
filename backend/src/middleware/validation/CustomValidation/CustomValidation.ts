export default class CustomValidation {
    msg: string;
    status: number;
    field: string | undefined;

    constructor(msg: string, status: number = 400, field?: string) {
        this.msg = msg;
        this.status = status
        this.field = field
    }

    get errorPayload() {
        let validationErrors: Record<string, string> | string = {}
        if (this.field !== undefined)
            validationErrors[this.field] = this.msg
        else
            validationErrors = this.msg
        return { validationErrors }
    }
}