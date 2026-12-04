import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';

import { IgrLinearGaugeModule } from 'igniteui-react-gauges';
import { IgrLinearGauge } from 'igniteui-react-gauges';


const mods: any[] = [
    IgrLinearGaugeModule
];
mods.forEach((m) => m.register());


export default class Sample extends React.Component<any, any> {
    private gauge: IgrLinearGauge
    private gaugeRef(r: IgrLinearGauge) {
        this.gauge = r;
        this.setState({});
    }

    constructor(props: any) {
        super(props);
        
        this.gaugeRef = this.gaugeRef.bind(this);
    }

    public render(): JSX.Element {
        return (
        <div className="container sample">



            <div className="container fill">
                <IgrLinearGauge
                    ref={this.gaugeRef}
                    height="80px"
                    width="400px"
                    minimumValue="0"
                    value="55"
                    maximumValue="100"
                    interval="10"
                    labelInterval="10"
                    labelExtent="0.025"
                    labelsPreTerminal="0"
                    labelsPostInitial="0"
                    fontBrush="dodgerblue"
                    font="11px Verdana">
                </IgrLinearGauge>
            </div>
        </div>
        );
    }



}


// rendering above component in the React DOM
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<Sample/>);