import React, { useEffect } from 'react';
import { switchTab } from '../../../features/item/itemSlice';
import { QuestionRender } from '../questionRender';
import { useDispatch } from 'react-redux';

export function Dativ() {
    const dispatch = useDispatch();
    
    useEffect(() => {
        dispatch(switchTab("DATIV"));
    }, [dispatch]);

    return (
        <QuestionRender />
    );
}
