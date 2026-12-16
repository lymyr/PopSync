import { useContext, useEffect, useRef, useState } from "react";
import Dialog from "../Dialog";
import type { LoadingErrorState } from "../../types/LoadingErrorState";
import type { UserSearchResult } from "../../pages/search/components/UserResults";
import UserContext from "../../features/auth/contexts/UserContext";
import removeNullType from "../../features/generic/utils/removeNullType";
import fetchSearchUser from "../../features/search/utils/fetchSearchUser";
import styles from "./InviteUsersDialog.module.css"
import useContextSelectedUsers from "../../features/watchGroup/hooks/useContextSelectedUsers";
import { useNavigate } from "react-router";
import PreviousPageContext from "../../features/generic/contexts/PreviousPageContext";
import UrlSearchParamsContext from "../../features/generic/contexts/UrlSearchParamsContext";

interface State extends LoadingErrorState {
    showLoadMore: boolean;
    lastId: null | number;
}

interface OpenState {
    open: boolean;
    setOpen: React.Dispatch<React.SetStateAction<boolean>>
}

export default function InviteUsersDialog({openState}: {openState?: OpenState}) {
    const {setUser} = removeNullType(useContext(UserContext))
    const {selectedUsers, setSelectedUsers} = useContextSelectedUsers()
    const prevPageLink = useContext(PreviousPageContext)
    const urlSearchParamsContext = useContext(UrlSearchParamsContext)

    const dialogRef = useRef<HTMLDialogElement>(null)
    const nav = useNavigate()

    const [inputValue, setInputValue] = useState("")
    const [state, setState] = useState<State>({
        showLoadMore: false,
        lastId: null,
        loading: false,
        error: null
    })
    const [users, setUsers] = useState<UserSearchResult[]>([])

    function handleSelect(user: UserSearchResult) {
        if (!selectedUsers.map(u => u.id).includes(user.id))
            setSelectedUsers([...selectedUsers, user])
    }

    const controller = new AbortController();

    async function handleSearchUsers(signal?: AbortSignal | null | undefined, freshUser?: boolean) {
        try {
            const searchParams = new URLSearchParams([
                ["username", inputValue],
                ...urlSearchParamsContext ? urlSearchParamsContext : []
            ])
            if (state.lastId !== null && !freshUser)
                searchParams.append("lastId", state.lastId.toString())
            
            const res = await fetchSearchUser(searchParams, setUser, {signal})
            if (res === undefined) 
                throw new Error("Something went wrong")
            if (freshUser)
                setUsers(res.data)
            else
                setUsers([...users, ...res.data])
            setState({loading: false, error: null, showLoadMore: res.canFetch, lastId: res.data.at(-1)?.id || null})
        }
        catch(e) {
            if (e instanceof Error && e.name != "AbortError")
                setState({...state, loading: false, error: e.message })
            else if (!(e instanceof Error))
                setState({...state, loading: false, error: "Something went wrong"})
        }
    }

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setState({loading: true, error: null, showLoadMore: false, lastId: null})
        setUsers([])
        const timeoutId = 
            inputValue === "" ? 
            (() => {
                setState({loading: false, error: null, showLoadMore: false, lastId: null})
                return undefined
            })() :
            setTimeout(async () => {
                await handleSearchUsers(controller.signal, true)
            }, 300)

        return () => {
            clearTimeout(timeoutId)
            controller.abort()
            setState({loading: true, error: null, showLoadMore: false, lastId: null})
        }

    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [inputValue])

    useEffect(() => {
        function handleClose() { 
            if (prevPageLink)
                nav(prevPageLink) 
            else if (openState)
                openState.setOpen(false)
        }
        const dRef = dialogRef.current
        if (openState === undefined || openState.open)
            dRef?.showModal()
        dRef?.addEventListener("close", handleClose)
        return () => dRef?.removeEventListener("close", handleClose)
    }, [prevPageLink, nav, openState])

    return (
        <Dialog 
            headerText="Invite Users"
            ref={dialogRef}
        >
            <div className={styles.container}>
                <section className={styles.inputSection}>
                    <h3><label htmlFor="search-user">Search User</label></h3>
                    <input
                        id="search-user"
                        placeholder="username"
                        onChange={(e) => setInputValue(e.target.value)}
                        value={inputValue}
                    />
                </section>
                <section className={styles.resultsSection}>
                    <h3>Results</h3>
                    <ul className={`list-reset ${styles.userListContainer}`}>
                        {
                            users.length > 0 &&
                            users.map(u => {
                                const includes = selectedUsers.map(u => u.id).includes(u.id)
                                return (
                                    <li 
                                        key={u.id}
                                        className={styles.userList}
                                    >   
                                        
                                        <div className={styles.userDetails}>
                                            <div className={styles.userPfp}>
                                                <img
                                                    className="profile"
                                                    alt="Profile Picture"
                                                    src={u.pfpPath}
                                                />
                                            </div>
                                            <p>{u.username}</p>
                                        </div>
                                        <button
                                            onClick={() => handleSelect(u)}
                                            disabled={includes}
                                        >
                                            {includes ? "Invited" : "Invite"}
                                        </button>
                                    </li>
                                )
                            })
                        }
                        {
                            state.error ?
                                <li className={styles.text}>{state.error}</li> :
                            state.loading ?
                                <li className={styles.text}>Loading...</li> :
                            state.showLoadMore ?
                                <button
                                    className={styles.loadMoreBtn}
                                    onClick={async () => {
                                        setState({...state, loading: true, error: null})
                                        await handleSearchUsers(controller.signal)
                                    }}
                                >
                                    Load More
                                </button> :
                            inputValue === "" ?
                                <li className={styles.text}>Type in the input box to look up users by their username.</li> :
                            users.length == 0 &&
                                <li className={styles.text}>No user found.</li>
                        }
                    </ul>
                </section>
            </div>
        </Dialog>
    )
}
