import type { MouseEventHandler } from "react";
import Dialog from "./Dialog";
import styles from "./ConfirmationDialog.module.css"
import type { LoadingErrorState } from "../types/LoadingErrorState";

type BaseProps = Parameters<typeof Dialog>[number]

interface Props extends Omit<BaseProps, "children" | "disableClose"> {
    text: string
    onConfirm: MouseEventHandler<HTMLButtonElement> 
    negative?: boolean
    state: LoadingErrorState
}

export default function ConfirmationDialog({
    ref, 
    headerText, 
    text, 
    state, 
    dialogAttr, 
    onConfirm,
    negative=false
}: Props) {
    return (
        <Dialog ref={ref} headerText={headerText} disableClose={state.loading} dialogAttr={dialogAttr}>
            <div className={styles.container}>
                <p>{text}</p>
                {state.error && <p className="error-text">{state.error}</p>}
                <div className={styles.btnContainer}>
                    <button disabled={state.loading} onClick={() => ref?.current?.close()}>Cancel</button>
                    <button
                        onClick={onConfirm}
                        disabled={state.loading}
                        className={negative ? "negativeActionBtn" : "actionBtn"}
                    >Confirm</button>
                </div>
            </div>
        </Dialog>
    )
}