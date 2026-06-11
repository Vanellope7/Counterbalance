import json
import math
import os
import time
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import pandas as pd
from sympy.physics.paulialgebra import epsilon

import metrics_utils
import utils

class MyJSONEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, np.integer):
            return int(obj)
        if isinstance(obj, np.floating):
            return float(obj)
        if isinstance(obj, np.ndarray):
            return obj.tolist()
        return super(MyJSONEncoder, self).default(obj)


class TrainDataGenerator(object):
    def __init__(self, version, metric, metric_type, max_depth=4, min_samples_split=2):
        self.algorithm_list = ['DAWA', 'Privelet', 'MWEM', 'HB', 'DPcube', 'Laplace', 'AHP', 'PHP', 'EFPA']
        self.max_depth = max_depth
        self.min_samples_split = min_samples_split
        self.error_cache = {}
        self.version = version
        self.tree = None
        self.error_data = {}
        self.metric = metric
        self.metric_type = metric_type

    def fit(self, X, dataset, epsilon):
        algorithm_list = self.algorithm_list
        t = 200
        metric = self.metric
        metric_type = self.metric_type
        best_algorithm_list = []
        best_error_list = []
        best_algorithm = None
        module_list = []
        raw_value = [0]*10 if metric_type == 'T' else 0
        for epsilon in [epsilon]: #np.arange(0.01, 1.01, 0.01):
            epsilon_str = f'{epsilon:.2f}'
            self.error_data[epsilon_str] = {}
            for algorithm in algorithm_list:
                self.error_data[epsilon_str][algorithm] = [raw_value for _ in range(len(dataset))]
        for epsilon in [epsilon]: #np.arange(0.01, 1.01, 0.01):
            epsilon_str = f'{epsilon:.2f}'
            for algorithm in algorithm_list:
                for dataIdx, data in enumerate(dataset):
                    for _ in range(t):
                        func = getattr(utils, 'run' + algorithm)
                        data = np.array(data)
                        data = data.astype(int)
                        noise_data = func(data, epsilon)
                        if metric_type != 'T':
                           self.error_data[epsilon_str][algorithm][dataIdx] += self._error_calculation(data, noise_data, metric, metric_type) / t
                           if math.isnan(self.error_data[epsilon_str][algorithm][dataIdx]):
                               print('xxx')
                        else:
                            for i in range(1, 11):
                                self.error_data[epsilon_str][algorithm][dataIdx][i-1] += self._error_calculation(data,
                                                                                                            noise_data,
                                                                                                            metric,
                                                                                                            metric_type, i*0.1) / t
                            self.error_data[epsilon_str][algorithm][dataIdx] = list(self.error_data[epsilon_str][algorithm][dataIdx])
            print(f'{epsilon} 执行完。')

            # print(f'epsilon {epsilon_str} done')
        with open(f'DELPHI_data/{self.version}_{metric}_{round(epsilon, 2)}_DELPHI_data.json', 'w', encoding='utf-8') as jsonFile:
            json.dump(self.error_data, jsonFile, ensure_ascii=False, cls=MyJSONEncoder)

    def _error_calculation(self, data, noise_data, metric, metric_type, scope=None):
        metric_func = getattr(metrics_utils, metric)
        if metric_type == 'T':
            error = metric_func(data, noise_data, scope)
        else:
            error = metric_func(data, noise_data)
        return error



# data_index = 1
#
# for data_index in range(1, 11):

def generate_prep_data(version, metrics, metrics_type_map, epsilon):

    if os.path.isfile(f'DELPHI_data/{version}_DELPHI_data.json'):
        return '跳过'

    for metric in metrics:

        # 获取特征向量
        histogram_feature = pd.read_csv(f"raw_data/train/{version}_{metric}_{'nnoisy'}_generated_lists_features.csv")
        # 获取直方图数据
        with open(f'raw_data/train/{version}_{metric}_generated_lists.json') as f:
            histograms_data = json.load(f)
            histograms_data = np.array(histograms_data, dtype=object)
        start = time.time()
        dt = TrainDataGenerator(version, metric, metrics_type_map[metric])

        dt.fit(histogram_feature, histograms_data, epsilon)

        end = time.time()

        print(f'生成决策树预处理数据时间开销: {end-start} s')
    return '完成'