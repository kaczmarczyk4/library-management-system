import React from "react";
import { Layout, Typography } from "antd";

const { Footer: AntFooter } = Layout;
const { Text } = Typography;

const Footer: React.FC = () => {
    return (
        <AntFooter
            style={{
                textAlign: "center",
                background: "#f5f5f5",
                borderTop: "1px solid #e8e8e8",
                padding: "12px 24px",
            }}
        >
            <Text
                type="secondary"
                style={{ fontSize: 12 }}
            >
                Book metadata and cover images are provided by Open Library (openlibrary.org) via
                its public APIs.
            </Text>
        </AntFooter>
    );
};

export default Footer;
