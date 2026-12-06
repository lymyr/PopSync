import { useContext, useEffect, useState } from "react";
import type { LoadingErrorState } from "../../types/LoadingErrorState";
import HeaderSection from "../../components/HeaderSection";
import { useParams } from "react-router";
import authFetch from "../../features/auth/utils/authFetch";
import removeNullType from "../../features/generic/utils/removeNullType";
import UserContext from "../../features/auth/contexts/UserContext";
import SectionText from "../../components/SectionText";
import type { SeriesDetails as SeriesDetailsType } from "../../types/tmdb/Series";
import type { MovieDetails  as MovieDetailsType } from "../../types/tmdb/Movies";
import TmdbDetails from "./components/TmdbDetails";

export interface TypedSeries extends SeriesDetailsType {type: "series" }
export interface TypedMovie extends MovieDetailsType {type: "movie" }

export default function TmdbPage() {
    const [data, setData] = useState<TypedSeries | TypedMovie>()
    const [pageState, setPageState] = useState<LoadingErrorState>({
        loading: false,
        error: null
    })
    const {setUser} = removeNullType(useContext(UserContext));
    const params = useParams()
    if (!(params.type == "movies" || params.type == "series"))
        throw new Error("invalid param type. expected 'movies' or 'series'")
    if (params.id === undefined)
        throw new Error("id param not found")

    useEffect(() => {
        const controller = new AbortController();
        ( async () => {
            try {

                setPageState({error: null, loading: true})
                const res = await authFetch(`/v1/media/${params.type}/${params.id}`, setUser, {signal: controller.signal})
                if (res.ok) {
                    if (params.type == "series") {
                        const json = await res.json() as {data: SeriesDetailsType}
                        setData({...json.data, type: "series"})
                    }
                    else {
                        const json = await res.json() as {data: MovieDetailsType}
                        setData({...json.data, type: "movie"})
                    }
                }
                else {
                    const genericErr = await res.text()
                    throw new Error(genericErr)
                }
                setPageState({error: null, loading: false})
            }
            catch(e) {
                if ((e instanceof Error && e.name != "AbortError"))
                    setPageState({error: e.message, loading: false})
                else if (!(e instanceof Error))
                    setPageState({error: "something went wrong", loading: false})
            }
        })();

        return () => controller.abort()

    }, [params.type, params.id, setUser])

    return (
        <HeaderSection title={`${params.type} Details`}>
            {
                pageState.error ?
                    <SectionText text={pageState.error}/> :
                pageState.loading ?
                    <SectionText text="Loading..." /> :
                data &&
                <TmdbDetails media={data}/>
            }
        </HeaderSection>
    )
}