import React from 'react';
import { render } from '@testing-library/react-native';
import { TamaguiProvider } from 'tamagui';
import config from '../tamagui.config';
import { Button, Card, Input, LoadingSkeleton, Spinner, EmptyState } from '../components/ui';

// Mock TamaguiProvider to avoid complex context issues in tests if needed, 
// but using real one is better for integration.
const Provider = ({ children }: { children: React.ReactNode }) => (
    <TamaguiProvider config={config}>
        {children}
    </TamaguiProvider>
);

describe('UI Components', () => {
    it('Button renders correctly', () => {
        const { getByText, toJSON } = render(
            <Provider>
                <Button>Test Button</Button>
            </Provider>
        );
        expect(getByText('Test Button')).toBeTruthy();
    });

    it('Card renders children', () => {
        const { getByText } = render(
            <Provider>
                <Card>
                    <Button>Card Content</Button>
                </Card>
            </Provider>
        );
        expect(getByText('Card Content')).toBeTruthy();
    });

    it('Input renders', () => {
        const { getByPlaceholderText } = render(
            <Provider>
                <Input placeholder="Enter text" />
            </Provider>
        );
        expect(getByPlaceholderText('Enter text')).toBeTruthy();
    });

    it('LoadingSkeleton renders', () => {
        const { getByTestId } = render(
            <Provider>
                <LoadingSkeleton testID="skeleton" />
            </Provider>
        );
        expect(getByTestId('skeleton')).toBeTruthy();
    });

    it('Spinner renders with message', () => {
        const { getByText } = render(
            <Provider>
                <Spinner message="Loading..." />
            </Provider>
        );
        expect(getByText('Loading...')).toBeTruthy();
    });

    it('EmptyState renders message', () => {
        const { getByText } = render(
            <Provider>
                <EmptyState message="No Data" description="Description" />
            </Provider>
        );
        expect(getByText('No Data')).toBeTruthy();
        expect(getByText('Description')).toBeTruthy();
    });
});
