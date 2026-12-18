interface UserDetails {
    id: number;
    pfpPath: string;
    username: string;
}

export interface Connection {
    dateAdded: Date;
    dateUpdated: Date;
    receiver: UserDetails;
    sender: UserDetails;
    status: "PENDING" | "ACCEPTED"
}