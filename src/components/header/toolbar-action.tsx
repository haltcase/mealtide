import type { ButtonProps, ElementProps } from "@mantine/core";
import { Button, Tooltip } from "@mantine/core";
import type { IconType } from "react-icons";

import { cx } from "@/lib/cx";

interface ToolbarActionProps extends ElementProps<"button">, Pick<ButtonProps, "loading"> {
	name: string;
	icon: IconType;
}

export const ToolbarAction: React.FC<ToolbarActionProps> = ({
	name,
	icon: Icon,
	className,
	...rest
}) => (
	<Tooltip classNames={{ tooltip: "sm:hidden" }} label={name}>
		<Button
			aria-label={name}
			classNames={{
				label: "leading-normal font-semibold [text-box-trim:none] max-sm:hidden",
				section: "h-5/6 max-sm:mx-0 max-sm:h-4/6 sm:h-1/2"
			}}
			variant="transparent"
			className={cx(
				"text-md text-primary hover:bg-primary-200 data-disabled:text-primary-300 mx-0 rounded-lg px-0 data-disabled:bg-transparent max-sm:w-full sm:mx-2 sm:px-4 md:min-w-max",
				className
			)}
			leftSection={<Icon className="aspect-square" size="1.25em" />}
			{...rest}>
			{name}
		</Button>
	</Tooltip>
);
