import type { ChangeEventHandler } from "react";
import styles from "./SearchBar.module.css"

interface Props {
    id: string,
    selectValues: SearchData["filter"][],
    searchData: SearchData,
    selectOnChange: ChangeEventHandler<HTMLSelectElement, HTMLSelectElement>,
    inputOnChange: ChangeEventHandler<HTMLInputElement, HTMLInputElement>,
    inputRef?: React.Ref<HTMLInputElement>
}

export interface SearchData {
    search: string;
    filter: "series" | "movies" | "users";
}

function capitalize(val: string) {
    return String(val).charAt(0).toUpperCase() + String(val).slice(1);
}

export default function SearchBar({
    id, searchData, selectOnChange,
    inputOnChange, inputRef, selectValues
}: Props) {
    return (
        <div className={styles.container}>
            <label htmlFor={`${id}-searchFilter`} className="hidden-visually">Filter Search</label>
            <select 
                id={`${id}-searchFilter`}
                onChange={selectOnChange}
                value={searchData.filter}
            >
                {selectValues.map(sv => <option key={sv} value={sv}>{capitalize(sv)}</option>)}
            </select>
            <input 
                type="search" 
                placeholder="Search" 
                ref={inputRef}
                onChange={inputOnChange}
                value={searchData.search}
            />
        </div>
    )
}