import {createContext, Dispatch, ReactNode, useContext, useReducer} from "react";
import SelectedItem from "../entity/SelectedItem";
import {CalendarViewType} from "../base/enum";

export interface CalendarState {
    selectedItem: SelectedItem;
    calendarViewType: CalendarViewType;
}

type CalendarAction =
    | { type: "updateSelectedItem"; payload: SelectedItem }
    | { type: "updateCalendarViewType"; payload: CalendarViewType };

const initialState: CalendarState = {
    selectedItem: new SelectedItem(),
    calendarViewType: CalendarViewType.MONTH,
};

function calendarReducer(state: CalendarState, action: CalendarAction): CalendarState {
    switch (action.type) {
        case "updateSelectedItem":
            return {...state, selectedItem: action.payload};
        case "updateCalendarViewType":
            return {...state, calendarViewType: action.payload};
        default:
            return state;
    }
}

const CalendarStateContext = createContext<CalendarState>(initialState);
const CalendarDispatchContext = createContext<Dispatch<CalendarAction>>(() => {});

export function CalendarStateProvider({children}: { children: ReactNode }) {
    const [state, dispatch] = useReducer(calendarReducer, initialState);
    return (
        <CalendarStateContext.Provider value={state}>
            <CalendarDispatchContext.Provider value={dispatch}>
                {children}
            </CalendarDispatchContext.Provider>
        </CalendarStateContext.Provider>
    );
}

export function useCalendarState(): CalendarState {
    return useContext(CalendarStateContext);
}

export function useCalendarDispatch(): Dispatch<CalendarAction> {
    return useContext(CalendarDispatchContext);
}

export const updateSelectedItem = (payload: SelectedItem): CalendarAction => ({
    type: "updateSelectedItem",
    payload,
});

export const updateCalendarViewType = (payload: CalendarViewType): CalendarAction => ({
    type: "updateCalendarViewType",
    payload,
});
