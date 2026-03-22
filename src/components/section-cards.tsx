import { IconTrendingDown, IconTrendingUp } from "@tabler/icons-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type SectionCardsProps = {
  totalResponses: number;
  avgGlobal: number;
  activeMinistries: number;
  selectedLabel: string;
};

export function SectionCards({
  totalResponses,
  avgGlobal,
  activeMinistries,
  selectedLabel,
}: SectionCardsProps) {
  const isGlobal = selectedLabel === "Todos los ministerios";

  return (
    <div className="grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4 dark:*:data-[slot=card]:bg-card">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Respuestas</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {totalResponses}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <IconTrendingUp />
              Total
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Participacion acumulada <IconTrendingUp className="size-4" />
          </div>
          <div className="text-muted-foreground">{selectedLabel}</div>
        </CardFooter>
      </Card>

      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Promedio global</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {avgGlobal}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <IconTrendingUp />
              /96
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Resultado promedio <IconTrendingUp className="size-4" />
          </div>
          <div className="text-muted-foreground">
            Evaluacion integral por respuestas registradas
          </div>
        </CardFooter>
      </Card>

      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Ministerios activos</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {activeMinistries}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <IconTrendingUp />
              Activos
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Cobertura ministerial <IconTrendingUp className="size-4" />
          </div>
          <div className="text-muted-foreground">Cantidad de ministerios con actividad</div>
        </CardFooter>
      </Card>

      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Estado de enfoque</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {isGlobal ? "General" : "Detalle"}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              {isGlobal ? <IconTrendingUp /> : <IconTrendingDown />}
              {isGlobal ? "Global" : "Filtrado"}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Vista actual del dashboard <IconTrendingUp className="size-4" />
          </div>
          <div className="text-muted-foreground">
            Cambia entre panorama general y ministerio especifico
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
