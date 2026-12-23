import styled from "styled-components";

export const MainLayout = styled.div`
    height: 100vh;
    width: 100%;
    display: flex;
    overflow: hidden;
    background: var(--bg-app);
`;

export const InnerLayout = styled.div`
    padding: 1.75rem 2.25rem;
    width: 100%;
    max-width: 1400px;
    margin: 0 auto;

    @media (max-width: 768px) {
        padding: 1.25rem 1rem;
    }
`;
